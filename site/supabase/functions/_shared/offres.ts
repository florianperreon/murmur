// Seul endroit du serveur où vivent les offres : nombre de rapports → prix en centimes, taxes comprises.
// La page a le sien, TOTAUX dans guichet.js. `just check` refuse un écart entre les deux, ou avec tarifs.html et legal.html.
export const PRIX: Record<number, number> = { 1: 3299, 2: 4398, 3: 5997 };
