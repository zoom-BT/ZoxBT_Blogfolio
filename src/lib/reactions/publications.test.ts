import { describe, expect, it } from 'vitest';
import { publicationTitle } from './publications';

describe('publicationTitle', () => {
  it('trouve le titre d’une publication existante, dans chaque rubrique', () => {
    expect(publicationTitle('blog', 'introduction-nlp-langues-africaines')).toMatch(/\S/);
    expect(publicationTitle('research', 'mci-dementia-prediction', 'en')).toMatch(/\S/);
    expect(publicationTitle('projects', 'ai-chatbot')).toMatch(/\S/);
  });

  it('exige le slug exact', () => {
    expect(publicationTitle('blog', 'nlp')).toBeNull();
    expect(publicationTitle('blog', 'inconnu')).toBeNull();
    expect(publicationTitle('research', 'introduction-nlp-langues-africaines')).toBeNull();
  });
});
