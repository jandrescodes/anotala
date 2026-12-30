<?php

use App\Models\ShoppingList;
use Illuminate\Support\Facades\Cache;

it('forbids unserializing objects from the cache', function () {
    expect(config('cache.serializable_classes'))->toBeFalse();
});

it('serializes the session as json', function () {
    expect(config('session.serialization'))->toBe('json');
});

it('does not rebuild a cached object as its class', function () {
    Cache::store('database')->put('probe', new ShoppingList(['name' => 'x']), 60);

    expect(Cache::store('database')->get('probe'))->toBeInstanceOf(__PHP_Incomplete_Class::class);
});

it('writes the session payload as json', function () {
    $session = app('session')->driver('array');

    $session->put('probe', 'value');
    $session->save();

    $payload = json_decode($session->getHandler()->read($session->getId()), true);

    expect($payload)->toHaveKey('probe', 'value');
});

it('rejects undeclared fields outside production', function () {
    $list = ShoppingList::factory()->create();

    $this->patchJson("/api/lists/{$list->slug}", ['name' => 'Renamed', 'slug' => 'hijacked'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('slug');
});

it('resolves lists in URLs by slug', function () {
    expect((new ShoppingList)->getRouteKeyName())->toBe('slug');
});
