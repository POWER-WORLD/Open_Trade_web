import type { FC } from "react";

type JsonLdProps = {
  data: Record<string, unknown> | Array<Record<string, unknown>>;
  id?: string;
};

/**
 * JsonLd Component
 * Renders schema.org structured data in JSON-LD format with XSS mitigation.
 */
export const JsonLd: FC<JsonLdProps> = ({ data, id }) => {
  const jsonString = JSON.stringify(data).replace(/</g, "\\u003c");

  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonString }}
    />
  );
};

export default JsonLd;

