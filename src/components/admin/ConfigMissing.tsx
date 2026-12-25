export default function ConfigMissing() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <h1 className="text-2xl font-bold">Configuration Supabase manquante</h1>
      <p className="mt-3 text-[var(--text-secondary)]">
        Les statistiques et l&apos;espace admin restent désactivés tant que ces trois variables ne sont pas définies :
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-6 font-mono text-sm">
        <li>NEXT_PUBLIC_SUPABASE_URL</li>
        <li>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</li>
        <li>SUPABASE_SECRET_KEY</li>
      </ul>
      <p className="mt-4 text-sm text-[var(--text-secondary)]">
        En local, dans le fichier <code>.env.local</code>. En ligne, dans les variables d&apos;environnement du projet Vercel.
        La marche à suivre est dans <code>docs/setup/statistiques-supabase.md</code>.
      </p>
    </main>
  );
}
