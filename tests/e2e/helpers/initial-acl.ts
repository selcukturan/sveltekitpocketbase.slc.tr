/// <reference types="node" />
import { readFileSync } from 'node:fs';

// Bu deponun başlangıç kaynakları: doğrudan migration'daki RESOURCES listesinden okunur (elle tutulan ikinci bir liste
// yok). Bu depoyu temel alan uygulamalar kendi kaynaklarını ayrı migration'la ya da ekrandan ekler; onların izinleri
// farklı olabilir, bu yüzden "Herkes → izinli" beklentisi yalnızca buradakilere uygulanır (acl-data.spec.ts).
// Bu depoya yeni bir migration'la kaynak eklenirse o migration'ın listesi de buraya eklenmeli.
const MIGRATIONS = ['.slc-production/pocketbase/pb_migrations/1757107394_initial_acl.js', '.slc-production/pocketbase/pb_migrations/1797587716_dev_drawer_form.js'];

// [key, parentKey, kind, label, icon, href, sort, actions?]
type Row = [key: string, parent: string | null, kind: string, label: string, icon: string, href: string, sort: number, actions?: string[]];

// Dosya yalnızca PocketBase'in verdiği migrate() işlevini çağırır; burada boş bir işlev verilir, hiçbir şey yazılmaz
const rows = MIGRATIONS.flatMap((file) => new Function('migrate', `${readFileSync(file, 'utf8')}\nreturn RESOURCES;`)(() => {}) as Row[]);

/** Başlangıç kaynaklarının anahtarları */
export const INITIAL_KEYS: ReadonlySet<string> = new Set(rows.map(([key]) => key));
/** Başlangıç kaynaklarının sayfa adresleri */
export const INITIAL_PAGES: readonly string[] = rows.map((row) => row[5]).filter(Boolean);
