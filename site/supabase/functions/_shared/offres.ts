// Seul endroit du serveur où vivent les offres : nombre de rapports → prix en centimes, taxes comprises.
// La page a le sien, TOTAUX dans guichet.js. `just check` refuse un écart entre les deux, ou avec tarifs.html et legal.html.
export const PRIX: Record<number, number> = { 1: 199, 3: 499, 10: 999 };
