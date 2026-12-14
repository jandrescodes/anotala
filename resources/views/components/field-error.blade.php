@props(['key', 'alert' => false])
@php
    if (!in_array($alert, [false, true, ''], true)) {
        throw new InvalidArgumentException('Unknown field-error alert ['.(is_scalar($alert) ? $alert : gettype($alert)).'].');
    }
@endphp
<p x-show="fieldError({!! $key !!})" x-text="fieldError({!! $key !!})" style="display: none"
    {{ $attributes->class(['text-sm text-red-600 dark:text-red-400'])->merge($alert === false ? [] : ['role' => 'alert']) }}></p>
