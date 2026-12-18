import { featuredProjects, otherProjects } from '@/data/projects';
import type { FeaturedProject } from '@/data/projects';
import { FeaturedCard } from '@/components/work/featured-card';
import { SecondaryRow } from '@/components/work/secondary-row';
import { ScrollHeading } from '@/components/shared/mask-reveal';

/**
 * Work section (FR-07…FR-10, FR-16): featured projects as compact cards in a
 * balanced grid, hairline rows for the rest. Column count follows the data so
 * the grid never strands an empty cell. Adding a data entry renders another
 * card through the same primitive.
 */
export function Work() {
  const count = featuredProjects.length;
  // Multiples of three get a 3-up wide band; anything else stays 2-up and lets
  // an odd trailing card span its row (see .showcase-wide).
  const cols = count > 2 && count % 3 === 0 ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2';
  const lastSpans = count > 1 && count % 2 === 1;

  return (
    <section id="work" aria-labelledby="work-heading" className="section-band px-[var(--gutter)]">
      <div className="mx-auto w-full max-w-[var(--content-wide)]">
      <header className="grid items-end gap-4 lg:grid-cols-[minmax(0,7ch)_minmax(0,1fr)]">
        <ScrollHeading>
          <p className="label-mono">Work</p>
        </ScrollHeading>
        <ScrollHeading delay={60}>
          <div>
            <h2
              id="work-heading"
              className="font-medium tracking-[-0.02em] text-[var(--ink)] text-[clamp(2.5rem,5vw,4.5rem)] leading-none"
            >
              Selected work
            </h2>
            <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
              Systems that run operations — designed, built, tested, and deployed end to end.
            </p>
          </div>
        </ScrollHeading>
      </header>

      <div className={`mt-8 grid gap-6 ${count > 1 ? cols : ''} lg:gap-8`}>
        {featuredProjects.map((project: FeaturedProject, index: number) => (
          <FeaturedCard
            key={project.slug}
            project={project}
            index={index}
            wide={lastSpans && index === count - 1}
          />
        ))}
      </div>

      <SecondaryRow items={otherProjects} />
      </div>
    </section>
  );
}
