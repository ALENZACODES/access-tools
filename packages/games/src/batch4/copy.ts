import type { Language } from "../types.js";

/**
 * English and French strings for the fourth batch of games. French uses a
 * no-break space (U+00A0) before ":" and before "$" and "¢", and a narrow
 * no-break space (U+202F) before "?" "!" ";". Game names stay in English in
 * both languages, as for every other game.
 */
export const BATCH_FOUR_COPY = {
  "family.money_sum": { en: "Adding coins", fr: "Additionner des pièces" },
  "family.letter_pattern": { en: "Letter pattern", fr: "Suite de lettres" },
  "family.midpoint": { en: "Number halfway", fr: "Nombre à mi-chemin" },
  "family.rotation": { en: "Turning", fr: "Rotation" },
  "family.line_position": { en: "Places in a line", fr: "Rang dans une file" },
  "family.calendar_months": { en: "Months in order", fr: "Mois dans l'ordre" },
  "family.doubling": { en: "Doubling and halving", fr: "Doubler et diviser par deux" },
  "name.coin-count": { en: "Coin Count", fr: "Coin Count" },
  "name.letter-step": { en: "Letter Step", fr: "Letter Step" },
  "name.half-way": { en: "Half Way", fr: "Half Way" },
  "name.turn-arrow": { en: "Turn Arrow", fr: "Turn Arrow" },
  "name.line-place": { en: "Line Place", fr: "Line Place" },
  "name.month-hop": { en: "Month Hop", fr: "Month Hop" },
  "name.double-or-half": { en: "Double or Half", fr: "Double or Half" },
  "summary.coin-count": {
    en: "A few Canadian coins are listed. Add them up and choose the total.",
    fr: "Quelques pièces canadiennes sont énumérées. Les additionner et choisir le total.",
  },
  "summary.letter-step": {
    en: "Three letters follow a pattern through the alphabet. Choose the letter that comes next.",
    fr: "Trois lettres suivent une régularité dans l'alphabet. Choisir la lettre qui vient ensuite.",
  },
  "summary.half-way": {
    en: "Two numbers are given. Choose the number exactly halfway between them.",
    fr: "Deux nombres sont donnés. Choisir le nombre exactement à mi-chemin entre eux.",
  },
  "summary.turn-arrow": {
    en: "An arrow points one way and turns a few quarter turns. Choose where it points now.",
    fr: "Une flèche pointe dans une direction puis tourne de quelques quarts de tour. Choisir où elle pointe maintenant.",
  },
  "summary.line-place": {
    en: "You are in a line and people leave or join ahead of you. Choose your new place.",
    fr: "Vous êtes dans une file et des personnes la quittent ou s'y joignent devant vous. Choisir votre nouveau rang.",
  },
  "summary.month-hop": {
    en: "Start from a month and move a few months forward or back. Choose the month you land on.",
    fr: "Partir d'un mois et avancer ou reculer de quelques mois. Choisir le mois d'arrivée.",
  },
  "summary.double-or-half": {
    en: "A number is given. Choose double it, or half of it.",
    fr: "Un nombre est donné. Choisir son double, ou sa moitié.",
  },
  "round.of": { en: "Question {n} of {total}.", fr: "Question {n} sur {total}." },
  "money.dollars": { en: "${amount}", fr: "{amount} $" },
  "coin.cents": { en: "{n}¢", fr: "{n} ¢" },
  "coin.prompt": {
    en: "{round} The coins are: {coins}. What do they add up to?",
    fr: "{round} Les pièces sont : {coins}. Quel est leur total ?",
  },
  "coin.detail": {
    en: "Three totals are listed. One of them is right. The coins are made up for the question.",
    fr: "Trois totaux sont proposés. L'un d'eux est juste. Les pièces sont inventées pour la question.",
  },
  "letter.prompt": {
    en: "{round} The letters are: {letters}. Which letter comes next?",
    fr: "{round} Les lettres sont : {letters}. Quelle lettre vient ensuite ?",
  },
  "letter.detail": {
    en: "The same number of letters is skipped each time, always forward through the alphabet.",
    fr: "Le même nombre de lettres est sauté chaque fois, toujours vers l'avant dans l'alphabet.",
  },
  "midpoint.prompt": {
    en: "{round} Which number is exactly halfway between {low} and {high}?",
    fr: "{round} Quel nombre est exactement à mi-chemin entre {low} et {high} ?",
  },
  "midpoint.detail": {
    en: "It is the same distance from both numbers.",
    fr: "Il est à la même distance des deux nombres.",
  },
  "direction.0": { en: "up", fr: "en haut" },
  "direction.1": { en: "right", fr: "à droite" },
  "direction.2": { en: "down", fr: "en bas" },
  "direction.3": { en: "left", fr: "à gauche" },
  "turn.clockwise": { en: "clockwise", fr: "dans le sens des aiguilles d'une montre" },
  "turn.counter": { en: "counterclockwise", fr: "dans le sens inverse des aiguilles d'une montre" },
  "turn.one": { en: "one quarter turn", fr: "un quart de tour" },
  "turn.many": { en: "{n} quarter turns", fr: "{n} quarts de tour" },
  "turn.prompt": {
    en: "{round} An arrow points {start}. It turns {turns} {way}. Where does it point now?",
    fr: "{round} Une flèche pointe {start}. Elle tourne de {turns} {way}. Où pointe-t-elle maintenant ?",
  },
  "turn.detail": {
    en: "The four answers are the four directions. A quarter turn clockwise takes up to right.",
    fr: "Les quatre réponses sont les quatre directions. Un quart de tour dans le sens des aiguilles d'une montre mène du haut vers la droite.",
  },
  "line.leave_ahead": {
    en: "{round} You are number {place} in a line, counted from the front. {people} people ahead of you leave the line. What number are you now?",
    fr: "{round} Vous êtes au rang {place} dans une file, en comptant depuis l'avant. {people} personnes devant vous quittent la file. À quel rang êtes-vous maintenant ?",
  },
  "line.join_ahead": {
    en: "{round} You are number {place} in a line, counted from the front. {people} people join the line ahead of you. What number are you now?",
    fr: "{round} Vous êtes au rang {place} dans une file, en comptant depuis l'avant. {people} personnes se placent devant vous. À quel rang êtes-vous maintenant ?",
  },
  "line.detail": {
    en: "The person at the front is number 1. Nobody behind you changes your place.",
    fr: "La personne à l'avant est au rang 1. Personne derrière vous ne change votre rang.",
  },
  "month.0": { en: "January", fr: "janvier" },
  "month.1": { en: "February", fr: "février" },
  "month.2": { en: "March", fr: "mars" },
  "month.3": { en: "April", fr: "avril" },
  "month.4": { en: "May", fr: "mai" },
  "month.5": { en: "June", fr: "juin" },
  "month.6": { en: "July", fr: "juillet" },
  "month.7": { en: "August", fr: "août" },
  "month.8": { en: "September", fr: "septembre" },
  "month.9": { en: "October", fr: "octobre" },
  "month.10": { en: "November", fr: "novembre" },
  "month.11": { en: "December", fr: "décembre" },
  "month.after": {
    en: "{round} Start in {month}. Move {n} months forward. Which month is it?",
    fr: "{round} Partir de {month}. Avancer de {n} mois. Quel mois est-ce ?",
  },
  "month.before": {
    en: "{round} Start in {month}. Move {n} months back. Which month is it?",
    fr: "{round} Partir de {month}. Reculer de {n} mois. Quel mois est-ce ?",
  },
  "month.detail": {
    en: "After December comes January, and before January comes December.",
    fr: "Après décembre vient janvier, et avant janvier vient décembre.",
  },
  "double.double": {
    en: "{round} What is double {number}?",
    fr: "{round} Quel est le double de {number} ?",
  },
  "double.half": {
    en: "{round} What is half of {number}?",
    fr: "{round} Quelle est la moitié de {number} ?",
  },
  "double.detail": {
    en: "Double means two times the number. Half means the number split into two equal parts.",
    fr: "Le double, c'est deux fois le nombre. La moitié, c'est le nombre partagé en deux parts égales.",
  },
} as const;

export type BatchFourCopyKey = keyof typeof BATCH_FOUR_COPY;

export function batchFourCopy(key: BatchFourCopyKey, language: Language): string {
  return BATCH_FOUR_COPY[key][language];
}

export function batchFourPhrase(key: BatchFourCopyKey, language: Language, values: Record<string, string | number> = {}): string {
  return batchFourCopy(key, language).replace(/\{([A-Za-z0-9_]+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
  );
}

export function batchFourPair(key: BatchFourCopyKey): Record<Language, string> {
  return { en: batchFourCopy(key, "en"), fr: batchFourCopy(key, "fr") };
}
