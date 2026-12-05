interface JsonLdScriptProps {
  data: Record<string, unknown>;
}

/**
 * Injecte un script JSON-LD sécurisé (échappement de '<' contre toute injection).
 */
export default function JsonLdScript({ data }: JsonLdScriptProps) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
