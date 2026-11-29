import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";

// Contrôle du journal (story 5.4) : scripts/verification/journal.sql recopie
// à la main la liste des événements (AD-13) et la liste des clés que le code
// écrit dans `details`. Ce test vérifie que ces listes suivent le code :
// - les événements sont exactement ceux de EVENEMENTS_JOURNAL ;
// - chaque clé écrite par `journaliser(…)` ou `erreurImprevue(…)` dans src/,
//   et par la sauvegarde de nuit, est dans la liste des clés permises.

vi.mock("@/server/supabase-secret", () => ({ creerClientSecret: vi.fn() }));

import { EVENEMENTS_JOURNAL } from "@/server/journal";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const sql = readFileSync(join(racine, "scripts", "verification", "journal.sql"), "utf8");

/** Bloc `nom(…) as ( values … )` de la requête. */
function blocValues(nom: string): string {
  const debut = sql.indexOf(`${nom}(`);
  expect(debut, `bloc ${nom} introuvable`).toBeGreaterThan(-1);
  return sql.slice(debut, sql.indexOf("\n),", debut));
}

const evenementsSql = [...blocValues("evenements").matchAll(/\(\d+, '([a-z_]+)', (?:true|false)\)/g)].map(
  (m) => m[1],
);
const clesSql = new Set([...blocValues("cles_permises").matchAll(/\('([a-z_]+)'\)/g)].map((m) => m[1]));

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

/** Texte de chaque appel `nom(…)`, parenthèses équilibrées. */
function appels(texte: string, nom: string): string[] {
  const resultats: string[] = [];
  let index = texte.indexOf(`${nom}(`);
  while (index !== -1) {
    let profondeur = 0;
    let fin = index + nom.length;
    for (; fin < texte.length; fin++) {
      if (texte[fin] === "(") profondeur++;
      if (texte[fin] === ")" && --profondeur === 0) break;
    }
    resultats.push(texte.slice(index, fin + 1));
    index = texte.indexOf(`${nom}(`, fin);
  }
  return resultats;
}

/** Clés des objets littéraux `{ … }` d'un appel (`cle: valeur` ou `cle`). */
function clesObjets(appel: string): string[] {
  // Les `${…}` des textes ne sont pas des objets.
  const sansGabarits = appel.replace(/\$\{[^}]*\}/g, "");
  return [...sansGabarits.matchAll(/\{([^{}]*)\}/g)].flatMap((m) =>
    m[1]
      .split(",")
      .map((morceau) => morceau.trim())
      .filter((morceau) => morceau !== "" && !morceau.startsWith("..."))
      .map((morceau) => /^([a-z_]+)\s*(?::|$)/.exec(morceau)?.[1])
      .filter((cle): cle is string => cle !== undefined),
  );
}

const CODE = fichiers(join(racine, "src")).filter((f) => /\.tsx?$/.test(f));
const clesCode = new Set(
  CODE.flatMap((f) => {
    const texte = readFileSync(f, "utf8");
    return [...appels(texte, "journaliser"), ...appels(texte, "erreurImprevue")].flatMap(clesObjets);
  }),
);
const sauvegarde = readFileSync(join(racine, "scripts", "sauvegarde", "sauvegarder.sh"), "utf8");
for (const m of sauvegarde.matchAll(/'([a-z_]+)', \(?:'/g)) clesCode.add(m[1]);

describe("scripts/verification/journal.sql suit le code", () => {
  it("contrôle exactement les événements de la liste fermée (AD-13)", () => {
    expect(evenementsSql).toEqual([...EVENEMENTS_JOURNAL]);
  });

  it("trouve des clés écrites par le code (le test lit bien les appels)", () => {
    for (const cle of ["email", "compte_id", "auteur", "reference", "etape", "page", "fichier"]) {
      expect(clesCode).toContain(cle);
    }
  });

  it("permet chaque clé que le code écrit dans `details`", () => {
    const manquantes = [...clesCode].filter((cle) => !clesSql.has(cle)).sort();
    expect(manquantes).toEqual([]);
  });

  it("n'affiche l'heure qu'en UTC et ne fait que lire", () => {
    expect(sql).toContain("at time zone 'UTC'");
    const sansCommentaires = sql.replace(/--.*$/gm, "");
    expect(sansCommentaires).not.toMatch(/\b(insert|update|delete|truncate|drop|alter|grant|create)\b/i);
  });
});
