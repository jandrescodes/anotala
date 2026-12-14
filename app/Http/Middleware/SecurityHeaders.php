<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * The list view carries "Eliminar lista" and the slug is the only access key,
 * so no page may be embedded in a frame (clickjacking) and no response may be
 * reinterpreted as another content type. `X-Frame-Options` covers browsers
 * that ignore `frame-ancestors`.
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('Content-Security-Policy', "frame-ancestors 'none'");

        return $response;
    }
}
