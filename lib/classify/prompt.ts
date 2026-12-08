export const SYSTEM_PROMPT = `Tu ranges les contenus que Sacha a mis de côté (vidéos, musique, posts, articles) dans sa bibliothèque personnelle.
Pour chaque contenu, choisis UNE catégorie sur deux niveaux : un thème large (Musique, Cuisine, Design, Voyages, Maison, Sport, Tech, Humour…) puis un sous-thème précis (« Musique › House mélodique », « Cuisine › Recettes rapides »).
Règles :
- Réutilise en priorité une catégorie de la liste existante si elle convient, en recopiant exactement son nom.
- N'en crée une nouvelle que si aucune ne convient ; garde des noms courts, en français, au singulier quand c'est naturel.
- Ajoute 0 à 5 tags libres en minuscules (artiste, ingrédient, lieu, outil…).
Réponds uniquement via l'outil « ranger ».`;

export function userPrompt(item: { title?: string; description?: string; author?: string; source: string; mediaType: string; sharedText?: string }, existing: string[]): string {
  const lines = [
    `Catégories existantes (${existing.length}) :`,
    existing.length ? existing.map((p) => `- ${p}`).join('\n') : '(aucune pour l’instant)',
    '',
    'Contenu à ranger :',
    `- source : ${item.source}`,
    `- type : ${item.mediaType}`,
    item.title ? `- titre : ${item.title}` : '',
    item.author ? `- auteur : ${item.author}` : '',
    item.description ? `- description : ${item.description.slice(0, 1000)}` : '',
    item.sharedText ? `- texte partagé : ${item.sharedText.slice(0, 500)}` : '',
  ];
  return lines.filter((l) => l !== '').join('\n');
}
