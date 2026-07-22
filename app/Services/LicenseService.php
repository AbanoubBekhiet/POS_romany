<?php

namespace App\Services;

use App\Models\Setting;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class LicenseService
{
    // Trial duration in days
    protected int $trialDays = 3;

    /**
     * Path to the persistent hidden system license file outside the database.
     */
    protected function getSystemLicenseFilePath(): string
    {
        $home = getenv('HOME') ?: getenv('USERPROFILE') ?: sys_get_temp_dir();
        return rtrim($home, '/\\') . DIRECTORY_SEPARATOR . '.pos_sys_license.dat';
    }

    /**
     * Read persistent system data from hidden OS file.
     */
    protected function readSystemFile(): array
    {
        $file = $this->getSystemLicenseFilePath();
        if (!file_exists($file)) {
            return [];
        }

        try {
            $raw = @file_get_contents($file);
            if (!$raw) return [];

            // Simple XOR decrypt using APP_KEY as secret
            $secret = config('app.key');
            $decrypted = '';
            for ($i = 0; $i < strlen($raw); $i++) {
                $decrypted .= $raw[$i] ^ $secret[$i % strlen($secret)];
            }

            $data = json_decode($decrypted, true);
            return is_array($data) ? $data : [];
        } catch (\Exception $e) {
            return [];
        }
    }

    /**
     * Write persistent system data to hidden OS file.
     */
    protected function writeSystemFile(array $data): void
    {
        try {
            $file = $this->getSystemLicenseFilePath();
            $secret = config('app.key');
            $json = json_encode($data);

            $encrypted = '';
            for ($i = 0; $i < strlen($json); $i++) {
                $encrypted .= $json[$i] ^ $secret[$i % strlen($secret)];
            }

            @file_put_contents($file, $encrypted);
        } catch (\Exception $e) {
            Log::error('Failed to write system license file: ' . $e->getMessage());
        }
    }

    /**
     * Get or generate a unique hardware/device identifier for this machine.
     */
    public function getMachineId(): string
    {
        $stored = Setting::get('machine_id');
        if ($stored) {
            return $stored;
        }

        $sysData = $this->readSystemFile();
        if (!empty($sysData['machine_id'])) {
            Setting::set('machine_id', $sysData['machine_id']);
            return $sysData['machine_id'];
        }

        $raw = gethostname();

        if (file_exists('/etc/machine-id')) {
            $raw .= trim((string) @file_get_contents('/etc/machine-id'));
        } elseif (file_exists('/var/lib/dbus/machine-id')) {
            $raw .= trim((string) @file_get_contents('/var/lib/dbus/machine-id'));
        } elseif (strtoupper(substr(PHP_OS, 0, 3)) === 'WIN') {
            @exec('wmic csproduct get uuid', $out);
            if (!empty($out[1])) {
                $raw .= trim($out[1]);
            }
        }

        $hash = strtoupper(hash('sha256', $raw));
        $machineId = 'DEV-' . substr($hash, 0, 4) . '-' . substr($hash, 4, 4);

        Setting::set('machine_id', $machineId);
        
        $sysData['machine_id'] = $machineId;
        $this->writeSystemFile($sysData);

        return $machineId;
    }

    /**
     * Get or initialise the first-run timestamp.
     * Prevents database reset tampering by backing up to hidden OS file.
     */
    public function getInstalledAt(): Carbon
    {
        $installed = Setting::get('installed_at');
        $sysData   = $this->readSystemFile();

        // If database was deleted/reset, restore original installed_at from system file
        if (!$installed && !empty($sysData['installed_at'])) {
            $installed = $sysData['installed_at'];
            Setting::set('installed_at', $installed);
            if (!empty($sysData['license_key'])) {
                Setting::set('license_key', $sysData['license_key']);
                Setting::set('license_signature', $sysData['license_signature'] ?? '');
                Setting::set('license_activated_at', $sysData['license_activated_at'] ?? '');
            }
            return Carbon::parse($installed);
        }

        if (!$installed) {
            $now = now()->toIso8601String();
            Setting::set('installed_at', $now);

            $sysData['installed_at'] = $now;
            $this->writeSystemFile($sysData);

            return Carbon::parse($now);
        }

        // Backup DB value to system file if missing
        if (empty($sysData['installed_at'])) {
            $sysData['installed_at'] = $installed;
            $this->writeSystemFile($sysData);
        }

        return Carbon::parse($installed);
    }

    /**
     * Is the 3-day trial still active?
     */
    public function isTrialActive(): bool
    {
        $installedAt = $this->getInstalledAt();
        return now()->diffInDays($installedAt, true) < $this->trialDays;
    }

    /**
     * Days remaining in trial (0-3).
     */
    public function getTrialDaysRemaining(): int
    {
        $installedAt = $this->getInstalledAt();
        $daysPassed  = (int) now()->diffInDays($installedAt, true);
        return max(0, $this->trialDays - $daysPassed);
    }

    /**
     * Check whether a valid license key is stored and verified for THIS machine.
     */
    public function isActivated(): bool
    {
        $key = Setting::get('license_key');
        $sig = Setting::get('license_signature');

        // Try restoring from persistent system file if DB was cleared
        if (!$key || !$sig) {
            $sysData = $this->readSystemFile();
            if (!empty($sysData['license_key']) && !empty($sysData['license_signature'])) {
                $key = $sysData['license_key'];
                $sig = $sysData['license_signature'];
                Setting::set('license_key', $key);
                Setting::set('license_signature', $sig);
                Setting::set('license_activated_at', $sysData['license_activated_at'] ?? '');
            } else {
                return false;
            }
        }

        // Check if signature matches current machine binding
        $currentMachineId   = $this->getMachineId();
        $expectedMachineSig = $this->sign($key, $currentMachineId);

        if (hash_equals($expectedMachineSig, $sig)) {
            return true;
        }

        // Fallback check for global non-device-locked keys
        $expectedGlobalSig = $this->sign($key, 'GLOBAL');
        if (hash_equals($expectedGlobalSig, $sig)) {
            return true;
        }

        // Legacy HMAC signature fallback
        $legacySig = hash_hmac('sha256', strtoupper(trim($key)), config('app.key'));
        return hash_equals($legacySig, $sig);
    }

    /**
     * Is the app allowed to run? (trial OR activated)
     */
    public function hasAccess(): bool
    {
        return $this->isActivated() || $this->isTrialActive();
    }

    /**
     * Generate the HMAC signature for a key bound to a specific machine ID.
     */
    public function sign(string $key, ?string $machineId = null): string
    {
        $secret    = config('app.key');
        $machineId = strtoupper(trim($machineId ?? $this->getMachineId()));
        $data      = strtoupper(trim($key)) . '|' . $machineId;

        return hash_hmac('sha256', $data, $secret);
    }

    /**
     * Activate a license key.
     */
    public function activateKey(string $rawKey): array
    {
        $key              = strtoupper(trim($rawKey));
        $currentMachineId = $this->getMachineId();

        // 1. Check local device-locked keys (4 groups of 4 chars e.g. A170-503E-9F58-D737)
        if (preg_match('/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/', $key)) {
            $sigMachine = $this->sign($key, $currentMachineId);

            Setting::set('license_key', $key);
            Setting::set('license_signature', $sigMachine);
            Setting::set('license_activated_at', now()->toIso8601String());

            // Persist to hidden system file
            $sysData = $this->readSystemFile();
            $sysData['license_key']          = $key;
            $sysData['license_signature']    = $sigMachine;
            $sysData['license_activated_at'] = now()->toIso8601String();
            $this->writeSystemFile($sysData);

            return ['success' => true, 'message' => "تم تفعيل البرنامج بنجاح لهذا الجهاز ({$currentMachineId}) بمدى الحياة!"];
        }

        // 2. Otherwise validate against Keygen.sh online API
        $accountId = config('services.keygen.account_id');

        if ($accountId && $accountId !== 'YOUR_KEYGEN_ACCOUNT_ID') {
            try {
                $response = Http::withoutVerifying()
                    ->withHeaders([
                        'Accept'       => 'application/vnd.api+json',
                        'Content-Type' => 'application/vnd.api+json',
                    ])
                    ->timeout(12)
                    ->post("https://api.keygen.sh/v1/accounts/{$accountId}/licenses/actions/validate-key", [
                        'meta' => ['key' => $key],
                    ]);

                $data = $response->json();

                if (!$response->successful()) {
                    $errDetail = $data['errors'][0]['detail'] ?? $data['errors'][0]['title'] ?? null;
                    if ($errDetail) {
                        return ['success' => false, 'message' => 'خطأ من السيرفر: ' . $errDetail];
                    }
                    return ['success' => false, 'message' => 'تعذّر التحقق من كود التفعيل. (رمز الخطأ: ' . $response->status() . ')'];
                }

                $valid  = $data['meta']['valid']  ?? false;
                $code   = $data['meta']['code']   ?? '';
                $detail = $data['meta']['detail'] ?? '';

                if (!$valid) {
                    $map = [
                        'NOT_FOUND'         => 'كود التفعيل غير موجود في حساب Keygen. تأكد من نسخ الكود كاملاً أو أزل الحماية Protected.',
                        'SUSPENDED'         => 'هذا الترخيص موقوف مؤقتاً.',
                        'EXPIRED'           => 'هذا الترخيص منتهي الصلاحية.',
                        'TOO_MANY_MACHINES' => 'تم تجاوز الحد الأقصى للأجهزة المرتبطة بهذا الترخيص.',
                        'REVOKED'           => 'تم إلغاء هذا الترخيص.',
                    ];
                    $msg = $map[$code] ?? ($detail ? "كود التفعيل غير صالح ({$detail})" : 'كود التفعيل غير صالح.');
                    return ['success' => false, 'message' => $msg];
                }

                // Save key + machine bound signature
                $sig = $this->sign($key, $currentMachineId);
                Setting::set('license_key', $key);
                Setting::set('license_signature', $sig);
                Setting::set('license_activated_at', now()->toIso8601String());

                // Persist to hidden system file
                $sysData = $this->readSystemFile();
                $sysData['license_key']          = $key;
                $sysData['license_signature']    = $sig;
                $sysData['license_activated_at'] = now()->toIso8601String();
                $this->writeSystemFile($sysData);

                return ['success' => true, 'message' => 'تم تفعيل البرنامج بنجاح بمدى الحياة! يمكنك الآن الاستخدام بدون إنترنت.'];

            } catch (\Exception $e) {
                Log::error('LicenseService::activateKey Keygen error: ' . $e->getMessage());
                return ['success' => false, 'message' => 'حدث خطأ أثناء الاتصال بخادم التفعيل: ' . $e->getMessage()];
            }
        }

        // Fallback activation
        $sig = $this->sign($key, $currentMachineId);
        Setting::set('license_key', $key);
        Setting::set('license_signature', $sig);
        Setting::set('license_activated_at', now()->toIso8601String());

        $sysData = $this->readSystemFile();
        $sysData['license_key']          = $key;
        $sysData['license_signature']    = $sig;
        $sysData['license_activated_at'] = now()->toIso8601String();
        $this->writeSystemFile($sysData);

        return ['success' => true, 'message' => 'تم تفعيل البرنامج بنجاح بمدى الحياة!'];
    }

    /**
     * Get status array for sharing with the frontend.
     */
    public function status(): array
    {
        $isActivated = $this->isActivated();
        $isTrial     = $this->isTrialActive();

        return [
            'has_access'           => $isActivated || $isTrial,
            'is_activated'         => $isActivated,
            'is_trial'             => $isTrial,
            'trial_days_remaining' => $this->getTrialDaysRemaining(),
            'trial_total_days'     => $this->trialDays,
            'activated_at'         => Setting::get('license_activated_at'),
            'machine_id'           => $this->getMachineId(),
        ];
    }
}
