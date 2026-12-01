import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { WorkshopIllustration } from '@/components/workshop-illustration';

const steps = [
  {
    title: 'Find your workshop',
    description: 'Explore practical engineering topics and see how many places are available.',
  },
  {
    title: 'Choose your seats',
    description: 'Sign in, choose your group size and send one reservation request.',
  },
  {
    title: 'Keep your confirmation',
    description: 'Get a clear result. If your connection drops, recover the same request.',
  },
];

export default function Home() {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-5 py-14 sm:px-8 sm:py-20"
    >
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col items-start gap-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
            Small groups. Big ideas.
          </p>
          <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            Make room for your next idea.
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
            Hands-on workshops for people who love building things. Find your next challenge and
            save a seat at the table.
          </p>
          <Button size="lg" render={<Link href="/workshops" />} nativeButton={false}>
            Explore workshops <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <p className="text-sm text-muted-foreground">
            Bring your curiosity. We will keep your place.
          </p>
        </div>
        <div className="rounded-3xl bg-secondary p-4 sm:p-7">
          <WorkshopIllustration />
          <p className="pb-3 text-center text-sm font-medium text-secondary-foreground">
            A little space for your next big idea.
          </p>
        </div>
      </section>
      <Separator />
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="flex scroll-mt-8 flex-col gap-8"
      >
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            From discovery to confirmation
          </p>
          <h2 id="how-it-works-heading" className="text-3xl font-semibold tracking-tight">
            Your next workshop, in three steps.
          </h2>
        </div>
        <ol className="grid gap-8 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-3">
              <p aria-hidden="true" className="font-mono text-sm text-primary">
                0{index + 1}
              </p>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="max-w-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
