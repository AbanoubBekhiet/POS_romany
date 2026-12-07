<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    public $timestamps = false;

    protected $fillable = ['key', 'value'];

    public static function get(string $key, mixed $default = null): mixed
    {
        try {
            return static::where('key', $key)->value('value') ?? $default;
        } catch (\Exception $e) {
            return $default;
        }
    }

    public static function set(string $key, mixed $value): void
    {
        static::updateOrCreate(['key' => $key], ['value' => $value]);
    }

    /**
     * Resolve the configured default POS customer ID, falling back to 'بيع يومي'
     * only when the setting has never been saved before.
     */
    public static function getDefaultCustomerId(): ?int
    {
        try {
            $row = static::where('key', 'default_customer_id')->first();
            if ($row !== null) {
                $id = $row->value ? (int) $row->value : null;
                if ($id && User::where('role', 'customer')->where('id', $id)->exists()) {
                    return $id;
                }
                return null;
            }

            $fallback = User::where('role', 'customer')->where('name', 'بيع يومي')->value('id');
            return $fallback ? (int) $fallback : null;
        } catch (\Exception $e) {
            return null;
        }
    }
}
