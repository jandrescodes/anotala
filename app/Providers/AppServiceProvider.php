<?php

namespace App\Providers;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {
        // Fuera de producción, un lazy loading o un atributo descartado en
        // silencio falla en vez de pasar inadvertido.
        Model::shouldBeStrict(! $this->app->isProduction());

        // Un campo que ninguna regla declara se rechaza en vez de ignorarse; en
        // producción no, para no romper a un cliente con la app antigua en caché.
        FormRequest::failOnUnknownFields(! $this->app->isProduction());
    }
}
