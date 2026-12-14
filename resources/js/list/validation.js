/**
 * Primer mensaje del servidor para cada campo que figura en `map`.
 * @param {Object<string, string[]>|null} errors Cuerpo `errors` de un 422.
 * @param {Object<string, string>} map Campo del servidor → clave de `fieldErrors`.
 * @returns {Object<string, string>} Solo los campos nombrados y con mensaje.
 */
export function fieldMessages(errors, map) {
    const messages = {};

    for (const [field, key] of Object.entries(map)) {
        const message = errors?.[field]?.[0];

        if (typeof message === 'string' && message !== '') {
            messages[key] = message;
        }
    }

    return messages;
}

/**
 * Errores en línea por campo y guarda de envío en vuelo.
 * Se mezcla en `listApp` con `compose()`; `this` es el componente y el estado
 * (`fieldErrors`, `inFlight`) vive en `list.js`.
 * @returns {object}
 */
export function validationMixin() {
    return {
        fieldError(key) {
            return this.fieldErrors[key] ?? '';
        },

        // Se reasigna el mapa entero: cada rechazo nuevo reemplaza el mensaje
        // anterior del campo (y Alpine ve el cambio sin depender de claves nuevas).
        setFieldErrors(messages) {
            if (Object.keys(messages).length === 0) {
                return false;
            }

            this.fieldErrors = { ...this.fieldErrors, ...messages };

            return true;
        },

        clearFieldError(key) {
            if (key in this.fieldErrors) {
                const { [key]: _removed, ...rest } = this.fieldErrors;
                this.fieldErrors = rest;
            }
        },

        // El mapa vive en el componente y no en el ítem porque `normalize()`
        // reemplaza el ítem entero en cada sync.
        clearItemErrors(id) {
            const prefix = `item:${id}:`;
            const rest = Object.fromEntries(
                Object.entries(this.fieldErrors).filter(([key]) => !key.startsWith(prefix)),
            );

            if (Object.keys(rest).length !== Object.keys(this.fieldErrors).length) {
                this.fieldErrors = rest;
            }
        },

        // Quita los errores de ítems que ya no están en la lista (borrados o
        // limpiados desde otro dispositivo); los de un ítem que sigue ahí no se tocan.
        pruneItemErrors() {
            const alive = new Set(this.items.map((item) => String(item.id)));
            const kept = Object.fromEntries(
                Object.entries(this.fieldErrors).filter(([key]) => {
                    const match = /^item:([^:]+):/.exec(key);

                    return !match || alive.has(match[1]);
                }),
            );

            if (Object.keys(kept).length !== Object.keys(this.fieldErrors).length) {
                this.fieldErrors = kept;
            }
        },

        // Deja a la vista el primer error (RF-11) y, solo en un envío explícito
        // (Enter o botón), mueve el foco a su campo (RF-10). Un envío por salida
        // de foco no roba el foco: el usuario ya fue a otro control (RF-38).
        // `pairs` es [clave de fieldErrors, id del input] en orden de pantalla.
        focusFirstError(pairs, explicit = true) {
            this.$nextTick(() => {
                const pair = pairs.find(([key]) => this.fieldError(key));
                const input = pair ? document.getElementById(pair[1]) : null;

                if (!input) {
                    return;
                }

                if (explicit) {
                    input.focus();
                }

                const error = document.getElementById(input.getAttribute('aria-describedby') ?? '');

                (error ?? input).scrollIntoView({ block: 'nearest' });
            });
        },

        hasItemError(id) {
            const prefix = `item:${id}:`;

            return Object.keys(this.fieldErrors).some((key) => key.startsWith(prefix));
        },

        // Devuelve `true` si el 422 nombraba algún campo del mapa y ya quedó en
        // línea; quien llama conserva además el aviso global.
        rejectWithFields(e, map) {
            if (!e || e.status !== 422) {
                return false;
            }

            return this.setFieldErrors(fieldMessages(e.errors, map));
        },

        // Un segundo envío del mismo campo mientras el primero sigue en vuelo
        // no hace nada; la clave se libera siempre al terminar.
        async guarded(key, fn) {
            if (this.inFlight.has(key)) {
                return undefined;
            }

            this.inFlight.add(key);

            try {
                return await fn();
            } finally {
                this.inFlight.delete(key);
            }
        },
    };
}
