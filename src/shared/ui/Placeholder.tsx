import { Card } from './Card';

interface PlaceholderProps {
  title: string;
  description: string;
  step: string;
}

export function Placeholder({ title, description, step }: PlaceholderProps) {
  return (
    <Card className="flex flex-col gap-3">
      <span className="w-fit rounded-full border border-line bg-surface-muted px-3 py-1 text-xs font-medium text-muted">
        {step}
      </span>
      <h2 className="text-xl font-semibold tracking-tight text-ink">{title}</h2>
      <p className="max-w-prose text-sm leading-relaxed text-muted">{description}</p>
    </Card>
  );
}
