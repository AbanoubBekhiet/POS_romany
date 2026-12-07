<?php

use App\Models\Cart;
use App\Models\Category;
use App\Models\Product;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => bcrypt('password'),
        'role' => 'admin',
    ]);
});

test('default customer falls back to بيع يومي when setting has never been saved', function () {
    $walkIn = User::create([
        'name' => 'بيع يومي',
        'role' => 'customer',
    ]);

    expect(Setting::getDefaultCustomerId())->toBe($walkIn->id);
});

test('settings page includes customers and current default customer id', function () {
    $customer = User::create([
        'name' => 'عميل مميز',
        'role' => 'customer',
    ]);
    Setting::set('default_customer_id', (string) $customer->id);

    $response = $this->actingAs($this->admin)->get('/settings');

    $response->assertStatus(200)
        ->assertInertia(fn ($page) => $page
            ->component('settings/Index')
            ->where('settings.default_customer_id', $customer->id)
            ->has('customers', 1)
            ->where('customers.0.id', $customer->id)
            ->where('customers.0.name', 'عميل مميز')
        );
});

test('updating settings saves default customer and clears empty-cart session customer', function () {
    $first = User::create(['name' => 'بيع يومي', 'role' => 'customer']);
    $second = User::create(['name' => 'أحمد علي', 'role' => 'customer']);

    $response = $this->actingAs($this->admin)
        ->withSession(['pos_active_customer_id' => $first->id])
        ->post('/settings', [
            'receipt_name' => 'متجر الاختبار',
            'phone1' => '01000000000',
            'phone2' => '',
            'default_customer_id' => $second->id,
        ]);

    $response->assertRedirect('/settings');
    expect(Setting::getDefaultCustomerId())->toBe($second->id);
    expect(session()->has('pos_active_customer_id'))->toBeFalse();
});

test('updating settings keeps session customer when active cart is not empty', function () {
    $first = User::create(['name' => 'عميل 1', 'role' => 'customer']);
    $second = User::create(['name' => 'عميل 2', 'role' => 'customer']);
    $category = Category::create(['name' => 'عام']);
    $product = Product::create([
        'name' => 'منتج تجريبي',
        'price' => 50,
        'cost_price' => 30,
        'stock' => 10,
        'unit' => 'علبة',
        'category_id' => $category->id,
    ]);
    Cart::create([
        'user_id' => $this->admin->id,
        'product_id' => $product->id,
        'quantity' => 1,
        'price' => 50,
        'total_price' => 50,
    ]);

    $response = $this->actingAs($this->admin)
        ->withSession(['pos_active_customer_id' => $first->id])
        ->post('/settings', [
            'receipt_name' => 'متجر الاختبار',
            'default_customer_id' => $second->id,
        ]);

    $response->assertRedirect('/settings');
    expect(Setting::getDefaultCustomerId())->toBe($second->id);
    expect(session('pos_active_customer_id'))->toBe($first->id);
});

test('clearing default customer in settings sets it to null without falling back', function () {
    User::create(['name' => 'بيع يومي', 'role' => 'customer']);

    $this->actingAs($this->admin)->post('/settings', [
        'receipt_name' => 'متجر الاختبار',
        'default_customer_id' => '',
    ])->assertRedirect('/settings');

    expect(Setting::getDefaultCustomerId())->toBeNull();
});

test('updating settings rejects non-customer user as default customer', function () {
    $response = $this->actingAs($this->admin)
        ->from('/settings')
        ->post('/settings', [
            'receipt_name' => 'متجر الاختبار',
            'default_customer_id' => $this->admin->id,
        ]);

    $response->assertSessionHasErrors('default_customer_id');
});

test('pos page receives configured default customer in appSettings', function () {
    $customer = User::create(['name' => 'عميل نقطة البيع', 'role' => 'customer']);
    Setting::set('default_customer_id', (string) $customer->id);

    $response = $this->actingAs($this->admin)->get('/pos');

    $response->assertStatus(200)
        ->assertInertia(fn ($page) => $page
            ->component('pos/Index')
            ->where('appSettings.default_customer_id', $customer->id)
        );
});

test('deleting the default customer clears the setting', function () {
    $customer = User::create(['name' => 'عميل للحذف', 'role' => 'customer']);
    Setting::set('default_customer_id', (string) $customer->id);

    $this->actingAs($this->admin)
        ->delete("/customers/{$customer->id}")
        ->assertRedirect('/customers');

    expect(Setting::getDefaultCustomerId())->toBeNull();
});
