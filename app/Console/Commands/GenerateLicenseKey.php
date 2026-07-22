<?php

namespace App\Console\Commands;

use App\Services\LicenseService;
use Illuminate\Console\Command;

class GenerateLicenseKey extends Command
{
    protected $signature   = 'license:generate {label? : Customer name or label} {--machine= : Specific Machine ID to bind (e.g. DEV-A1B2-C3D4)}';
    protected $description = 'Generate an offline license key locked to a customer or specific device ID';

    public function handle(LicenseService $licenseService): int
    {
        $label     = $this->argument('label') ?? 'Customer';
        $machineId = $this->option('machine');

        // Build a key in format AAAA-BBBB-CCCC-DDDD using random bytes
        $random = strtoupper(bin2hex(random_bytes(8)));
        $key    = implode('-', str_split($random, 4));

        // Sign key bound to machine or global
        $sig = $licenseService->sign($key, $machineId ?? $licenseService->getMachineId());

        $this->info('');
        $this->info('═══════════════════════════════════════════════════════');
        $this->info("  License Key : {$key}");
        $this->info("  Customer    : {$label}");
        if ($machineId) {
            $this->info("  Machine ID  : {$machineId} (Locked to this device)");
        } else {
            $this->info("  Machine ID  : " . $licenseService->getMachineId() . " (Current local machine)");
        }
        $this->info("  Signature   : {$sig}");
        $this->info('  Instructions: Send the License Key to the customer.');
        $this->info('═══════════════════════════════════════════════════════');
        $this->info('');

        return self::SUCCESS;
    }
}
