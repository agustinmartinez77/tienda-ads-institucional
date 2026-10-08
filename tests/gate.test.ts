import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const PAGINA = resolve(__dirname, '../src/pages/entrar.astro');
const CODIGO = 'BienTienda2026';

describe('pagina de acceso', () => {
  it('existe', () => {
    expect(existsSync(PAGINA)).toBe(true);
  });

  it('NO contiene el codigo de acceso', () => {
    // El diseño depende de esto: la pagina guarda en la cookie lo que se
    // escribio, sin compararlo, y nginx compara del otro lado. Si el codigo
    // apareciera aca, viajaria al navegador y cualquiera que mire el fuente
    // lo tendria.
    const fuente = readFileSync(PAGINA, 'utf8');
    expect(fuente).not.toContain(CODIGO);
  });

  it('escribe la cookie con el nombre que espera nginx', () => {
    const fuente = readFileSync(PAGINA, 'utf8');
    expect(fuente).toContain('tienda_acceso');
  });

  it('recorta el valor antes de guardarlo', () => {
    // Un espacio pegado al copiar el codigo desde un mail daria "codigo
    // incorrecto" sin ninguna pista de por que.
    const fuente = readFileSync(PAGINA, 'utf8');
    expect(fuente).toContain('trim()');
  });

  it('solo pone Secure cuando el protocolo es https', () => {
    // Si fuera incondicional, el navegador descartaria la cookie en
    // http://localhost y no se podria probar el gate localmente.
    const fuente = readFileSync(PAGINA, 'utf8');
    expect(fuente).toContain("location.protocol === 'https:'");
  });
});
