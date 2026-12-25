import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/constants';

export function generateStaticParams() {
  return [{ locale: 'fr' }, { locale: 'en' }];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: locale === 'fr' ? 'Confidentialité' : 'Privacy' };
}

interface Section {
  title: string;
  items: string[];
}

const CONTENT: Record<'fr' | 'en', { title: string; intro: string; sections: Section[]; contact: string; updated: string }> = {
  fr: {
    title: 'Confidentialité',
    intro:
      "Ce site mesure son audience pour que je sache quels articles sont lus et d'où viennent les visiteurs. Il permet aussi de commenter et de liker les publications avec un compte. Voici exactement ce qui est gardé, et ce qui ne l'est pas.",
    sections: [
      {
        title: 'Ce qui est mesuré',
        items: [
          'Les pages consultées, le temps passé sur chacune et la profondeur de défilement.',
          'Quelques clics : téléchargement du CV, liens vers d’autres sites, boutons de partage, changement de langue, envoi du formulaire de contact.',
          "La provenance de la visite : le site d'où vous venez (LinkedIn, Google, WhatsApp...) ou un lien de campagne.",
          "Une localisation approximative (pays, région, ville) déduite de l'adresse IP par l'hébergeur.",
          "Le type d'appareil, le système, le navigateur, la largeur d'écran et la langue du navigateur.",
          "Le réseau d'origine (opérateur, entreprise ou université), quand ce service est activé.",
        ],
      },
      {
        title: "Ce qui n'est pas fait",
        items: [
          'Aucun cookie de suivi, aucun stockage dans votre navigateur pour vous suivre.',
          "Votre adresse IP n'est jamais enregistrée. Elle sert seulement, avec votre navigateur et une clé aléatoire changée chaque jour, à calculer une empreinte qui permet de compter les visiteurs du jour. Le lendemain, cette empreinte change et ne peut plus être reliée à la précédente.",
          'Aucun traceur publicitaire ni outil de statistiques tiers.',
          'Aucune revente ni aucun partage de ces données.',
        ],
      },
      {
        title: 'Comptes, commentaires et likes',
        items: [
          "Lire le site ne demande aucun compte. Un compte n'est demandé que pour commenter ou liker, afin de savoir qui commente et qui like.",
          'Vous pouvez vous connecter avec Google ou avec un code reçu par email. Avec Google, Google sait que vous vous êtes connecté à ce site.',
          'Ce qui est gardé : votre adresse email, votre nom affiché, votre photo Google si vous passez par Google, vos commentaires et vos likes.',
          "Votre nom, votre photo et vos commentaires sont publics. Votre adresse email n'est jamais affichée : seul Balbino la voit, dans la page d'administration et dans l'email qui le prévient d'un nouveau commentaire.",
          'La photo des comptes Google est affichée depuis les serveurs de Google.',
          'Un cookie de session est posé seulement si vous vous connectez, pour que vous restiez connecté. Il ne sert pas à vous suivre.',
          "Pour supprimer votre compte, vos commentaires et vos likes, écrivez à l'adresse indiquée plus bas.",
        ],
      },
      {
        title: 'Hébergeurs et services utilisés',
        items: [
          "Vercel héberge le site et fournit la localisation approximative à partir de l'adresse IP.",
          'Supabase stocke les statistiques dans une base de données protégée, que seul le serveur du site peut lire.',
          "IPinfo, s'il est activé, donne le nom du réseau d'origine.",
          'Supabase gère aussi les comptes, les commentaires et les likes, dans la même base protégée.',
          "Google sert à la connexion « Continuer avec Google ». Gmail envoie les codes de connexion et les emails de notification.",
          'Le formulaire de contact passe par Web3Forms, qui ne reçoit que ce que vous choisissez de lui envoyer.',
        ],
      },
      {
        title: 'Conservation',
        items: [
          "Les statistiques sont conservées sans limite de durée. Si la base devient trop volumineuse, les plus anciennes seront regroupées par jour.",
          "Les comptes, les commentaires et les likes sont gardés jusqu'à ce que vous demandiez leur suppression.",
        ],
      },
    ],
    contact:
      "Responsable : Balbino Tchoutzine. Pour toute question ou demande de suppression, écrivez à {email}. Pour un compte, indiquez l'adresse email utilisée. Pour les statistiques, comme aucune donnée enregistrée ne permet de vous reconnaître, il est difficile de retrouver vos visites une à une, mais je répondrai à chaque demande.",
    updated: 'Dernière mise à jour : 26 décembre 2026',
  },
  en: {
    title: 'Privacy',
    intro:
      'This site measures its audience so I know which articles are read and where visitors come from. It also lets you comment on and like publications with an account. Here is exactly what is kept, and what is not.',
    sections: [
      {
        title: 'What is measured',
        items: [
          'The pages you view, the time spent on each and how far you scroll.',
          'A few clicks: CV downloads, links to other sites, share buttons, language switch, contact form submission.',
          'Where the visit comes from: the site that sent you (LinkedIn, Google, WhatsApp...) or a campaign link.',
          'An approximate location (country, region, city) derived from the IP address by the host.',
          'Device type, operating system, browser, screen width and browser language.',
          'The origin network (operator, company or university), when this service is enabled.',
        ],
      },
      {
        title: 'What is not done',
        items: [
          'No tracking cookie, nothing stored in your browser to follow you.',
          'Your IP address is never stored. Together with your browser and a random key that changes every day, it only serves to compute a fingerprint used to count the day’s visitors. The next day the fingerprint changes and cannot be linked to the previous one.',
          'No advertising tracker and no third-party analytics tool.',
          'This data is never sold or shared.',
        ],
      },
      {
        title: 'Accounts, comments and likes',
        items: [
          'Reading the site needs no account. An account is only asked for to comment or like, so that I know who comments and who likes.',
          'You can sign in with Google or with a code sent by email. With Google, Google knows that you signed in to this site.',
          'What is kept: your email address, your display name, your Google photo if you use Google, your comments and your likes.',
          'Your name, photo and comments are public. Your email address is never shown: only Balbino sees it, in the admin page and in the email that tells him about a new comment.',
          'The photo of Google accounts is displayed from Google’s servers.',
          'A session cookie is set only if you sign in, so that you stay signed in. It is not used to follow you.',
          'To delete your account, comments and likes, write to the address given below.',
        ],
      },
      {
        title: 'Hosts and services',
        items: [
          'Vercel hosts the site and provides the approximate location from the IP address.',
          'Supabase stores the statistics in a protected database that only the site’s server can read.',
          'IPinfo, when enabled, provides the name of the origin network.',
          'Supabase also handles accounts, comments and likes, in the same protected database.',
          'Google is used for “Continue with Google”. Gmail sends the sign-in codes and the notification emails.',
          'The contact form goes through Web3Forms, which only receives what you choose to send it.',
        ],
      },
      {
        title: 'Retention',
        items: [
          'Statistics are kept with no time limit. If the database grows too large, the oldest ones will be grouped by day.',
          'Accounts, comments and likes are kept until you ask for their deletion.',
        ],
      },
    ],
    contact:
      'Data controller: Balbino Tchoutzine. For any question or deletion request, write to {email}. For an account, give the email address you used. For statistics, since no stored data can identify you, finding your visits one by one is hard, but I will answer every request.',
    updated: 'Last updated: December 26, 2026',
  },
};

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const c = CONTENT[locale === 'en' ? 'en' : 'fr'];
  const email = SITE_CONFIG.author.email;
  const [before, after] = c.contact.split('{email}');

  return (
    <div className="pt-20">
      <article className="mx-auto max-w-3xl px-4 py-16 md:px-8">
        <h1 className="text-4xl font-black">{c.title}</h1>
        <p className="mt-4 text-lg text-[var(--text-secondary)]">{c.intro}</p>

        {c.sections.map((section) => (
          <section key={section.title} className="mt-10">
            <h2 className="text-xl font-bold">{section.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6 text-[var(--text-secondary)]">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}

        <section className="mt-10">
          <h2 className="text-xl font-bold">Contact</h2>
          <p className="mt-3 text-[var(--text-secondary)]">
            {before}
            <a href={`mailto:${email}`} className="text-[var(--text-primary)] underline underline-offset-2">
              {email}
            </a>
            {after}
          </p>
        </section>

        <p className="mt-12 text-sm text-[var(--text-tertiary)]">{c.updated}</p>
      </article>
    </div>
  );
}
