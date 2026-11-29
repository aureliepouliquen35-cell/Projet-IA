import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// Couverture des règles métier (SM-8, NFR-14, story 5.4).
// Chaque règle RM-1 à RM-14 qui concerne une fonction réalisée a son propre
// fichier dans tests/regles/, nommé `rm-NN-….test.ts`, qui cite la règle et
// contient au moins un test. RM-13 (anonymisation, FR-29) et RM-14
// (attribution, FR-18) relèvent de l'epic 6 (Should), non réalisé : elles
// n'ont pas encore de test. Quand l'une d'elles sera réalisée, retirez-la de
// NON_REALISEES et ajoutez son fichier.

const dossier = dirname(fileURLToPath(import.meta.url));
const fichiers = readdirSync(dossier);

const NON_REALISEES = new Map([
  [13, "anonymisation (FR-29, epic 6)"],
  [14, "attribution (FR-18, epic 6)"],
]);

const REGLES = Array.from({ length: 14 }, (_, i) => i + 1);
const REALISEES = REGLES.filter((n) => !NON_REALISEES.has(n));

/** Fichiers d'une règle, quelle que soit leur extension. */
function fichiersDe(numero: number): string[] {
  const prefixe = `rm-${String(numero).padStart(2, "0")}-`;
  return fichiers.filter((nom) => nom.toLowerCase().startsWith(prefixe));
}

describe("SM-8 : un test par règle métier réalisée", () => {
  it.each(REALISEES)("RM-%i a exactement un fichier de test, qui cite la règle et contient un test", (numero) => {
    const trouves = fichiersDe(numero);
    expect(trouves).toHaveLength(1);
    expect(trouves[0]).toMatch(/\.test\.ts$/);
    const texte = readFileSync(join(dossier, trouves[0]), "utf8");
    expect(texte).toMatch(new RegExp(`RM-${numero}\\b`));
    expect(texte).toMatch(/\b(?:it|test)(?:\.each\([^)]*\))?\(/);
  });

  it("les règles non réalisées (Should) n'ont pas de fichier de test", () => {
    for (const numero of NON_REALISEES.keys()) {
      expect(fichiersDe(numero)).toEqual([]);
    }
  });

  it("chaque fichier rm-… est bien nommé (rm-NN-….test.ts, de RM-1 à RM-14)", () => {
    const malNommes = fichiers.filter((nom) => {
      if (!/^rm-/i.test(nom)) return false;
      const numero = /^rm-(\d{2})-[^.]+.*\.test\.ts$/.exec(nom)?.[1];
      return numero === undefined || Number(numero) < 1 || Number(numero) > 14;
    });
    expect(malNommes).toEqual([]);
  });
});
