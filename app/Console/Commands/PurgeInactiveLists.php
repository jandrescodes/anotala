<?php

namespace App\Console\Commands;

use App\Models\ShoppingList;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

/**
 * Lists without usage or modification activity during the configured
 * inactivity period are abandoned; this command physically deletes them with
 * their items. The Hostinger cron invokes it (constitution 5: the app keeps
 * no scheduler of its own).
 */
#[Signature('lists:purge-inactive')]
#[Description('Borra físicamente las listas inactivas (sin uso ni modificación durante el periodo configurado)')]
class PurgeInactiveLists extends Command
{
    public function handle(): int
    {
        $configured = config('shopping_list.inactive_months');

        // Con 0 o un texto el corte sería "ahora" y se borrarían todas las listas.
        // El booleano se descarta aparte porque `true` pasaría como 1.
        $months = is_bool($configured) ? false : filter_var($configured, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

        if ($months === false) {
            $this->error('Indica SHOPPING_LIST_INACTIVE_MONTHS con un número entero de meses, 1 o más (p. ej. 12).');

            return self::FAILURE;
        }

        $cutoff = now()->subMonths($months);
        $count = 0;

        ShoppingList::query()->inactiveSince($cutoff)->eachById(function (ShoppingList $list) use (&$count) {
            $list->deleteWithItems();
            $count++;
        });

        $this->info("Listas purgadas: {$count}");

        return self::SUCCESS;
    }
}
