interface MarkdownBodyProps {
  content: string;
  dropCap?: boolean;
}

/**
 * Safe editorial text renderer supporting paragraphs, ## / ### headings,
 * blockquotes (>), and bullet/numbered lists without dangerous HTML injection.
 */
export function MarkdownBody({ content, dropCap = false }: MarkdownBodyProps) {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  let renderedFirstParagraph = false;

  return (
    <div className="editorial-prose text-[#1B1917] dark:text-[#E8E4DC]">
      {blocks.map((block, idx) => {
        if (block.startsWith('### ')) {
          return (
            <h3 key={idx} className="text-[#1B1917] dark:text-[#F3F0EA]">
              {block.slice(4)}
            </h3>
          );
        }
        if (block.startsWith('## ')) {
          return (
            <h2 key={idx} className="text-[#1B1917] dark:text-[#F3F0EA]">
              {block.slice(3)}
            </h2>
          );
        }
        if (block.startsWith('> ')) {
          const quoteText = block
            .split('\n')
            .map((line) => line.replace(/^>\s?/, ''))
            .join(' ')
            .replace(/^["“]|["”]$/g, '');
          return (
            <blockquote key={idx} className="text-[#1B1917] dark:text-[#F3F0EA] lang-ne">
              “{quoteText}”
            </blockquote>
          );
        }
        const lines = block.split('\n').map((l) => l.trim());
        const isBulletList = lines.length > 0 && lines.every((l) => l.startsWith('- ') || l.startsWith('* '));
        if (isBulletList) {
          return (
            <ul key={idx}>
              {lines.map((line, i) => (
                <li key={i}>{line.slice(2)}</li>
              ))}
            </ul>
          );
        }

        const applyDropCap = dropCap && !renderedFirstParagraph;
        renderedFirstParagraph = true;
        return (
          <p
            key={idx}
            className={
              applyDropCap
                ? 'first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.88] first-letter:text-[#1E3A5F] dark:first-letter:text-[#7FA3C7]'
                : ''
            }
          >
            {block.split('\n').map((line, i, arr) => (
              <span key={i}>
                {line}
                {i < arr.length - 1 && <br />}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
