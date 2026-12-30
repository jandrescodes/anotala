<?php

use App\Models\ShoppingList;

it('sends Referrer-Policy: no-referrer on pages and API responses', function () {
    $list = ShoppingList::factory()->create();

    $this->get("/l/{$list->slug}")->assertHeader('Referrer-Policy', 'no-referrer');
    $this->getJson("/api/lists/{$list->slug}")->assertHeader('Referrer-Policy', 'no-referrer');
});

it('sends Strict-Transport-Security', function () {
    $this->get('/')->assertHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
});

it('does not grant cross-origin access to the API', function () {
    $list = ShoppingList::factory()->create();

    $this->getJson("/api/lists/{$list->slug}", ['Origin' => 'https://evil.example'])
        ->assertOk()
        ->assertHeaderMissing('Access-Control-Allow-Origin');
});

it('forbids embedding pages and API responses in a frame', function () {
    $list = ShoppingList::factory()->create();

    foreach ([$this->get("/l/{$list->slug}"), $this->getJson("/api/lists/{$list->slug}"), $this->get('/')] as $response) {
        $response
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Content-Security-Policy', "frame-ancestors 'none'");
    }
});

it('forbids MIME sniffing', function () {
    $list = ShoppingList::factory()->create();

    $this->get("/l/{$list->slug}")->assertHeader('X-Content-Type-Options', 'nosniff');
    $this->getJson("/api/lists/{$list->slug}")->assertHeader('X-Content-Type-Options', 'nosniff');
});

it('keeps the security headers on 404, 422 and 429 responses', function () {
    useProductionRateLimitStore();

    $missing = $this->getJson('/api/lists/does-not-exist-000000')->assertNotFound();
    $invalid = $this->postJson('/api/lists', [])->assertUnprocessable();

    foreach (range(1, 9) as $i) {
        $this->postJson('/api/lists', ['name' => "List {$i}"])->assertCreated();
    }

    $throttled = $this->postJson('/api/lists', ['name' => 'One too many'])->assertStatus(429);

    foreach ([$missing, $invalid, $throttled] as $response) {
        $response
            ->assertHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
            ->assertHeader('Referrer-Policy', 'no-referrer')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Content-Security-Policy', "frame-ancestors 'none'");
    }
});
