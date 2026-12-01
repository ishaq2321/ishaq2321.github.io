"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { config } from "@/lib/config";
import type { Figure, SectionProps } from "@/app/types";
import { SectionHeader } from "@/app/components/SectionHeader";
import { SpotlightCard } from "@/app/components/SpotlightCard";
import { Plate } from "@/app/components/Plate";
import { useReveal } from "@/app/components/useReveal";

interface NpmStat {
  weekly: number;
  total: number;
}
type NpmStatsPayload = { packages: Record<string, NpmStat> };

/** Shared cache so every card reads the static payload once. */
let npmStatsPromise: Promise<NpmStatsPayload | null> | null = null;
function loadNpmStats(): Promise<NpmStatsPayload | null> {
  if (!npmStatsPromise) {
    npmStatsPromise = fetch("/npm-stats.json")
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null);
  }
  return npmStatsPromise;
}

/** Live numbers straight from the npm registry API. */
async function fetchLiveNpmStat(name: string): Promise<NpmStat | null> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const [weeklyRes, rangeRes] = await Promise.all([
      fetch(`https://api.npmjs.org/downloads/point/last-week/${name}`),
      fetch(`https://api.npmjs.org/downloads/range/2000-01-01:${today}/${name}`),
    ]);
    if (!weeklyRes.ok && !rangeRes.ok) return null;
    const weekly = weeklyRes.ok ? ((await weeklyRes.json()).downloads ?? 0) : 0;
    let total = 0;
    if (rangeRes.ok) {
      const data = await rangeRes.json();
      total = Array.isArray(data.downloads)
        ? data.downloads.reduce(
            (sum: number, d: { downloads?: number }) => sum + (d.downloads ?? 0),
            0
          )
        : 0;
    }
    return weekly > 0 || total > 0 ? { weekly, total } : null;
  } catch {
    return null;
  }
}

async function loadNpmStat(name: string): Promise<NpmStat | null> {
  const live = await fetchLiveNpmStat(name);
  if (live) return live;
  const snapshot = await loadNpmStats();
  const stat = snapshot?.packages?.[name];
  return stat && (stat.weekly > 0 || stat.total > 0) ? stat : null;
}

function useNpmDownloads(packageName?: string): NpmStat | null {
  const [downloads, setDownloads] = useState<NpmStat | null>(null);

  useEffect(() => {
    if (!packageName) return;
    let cancelled = false;
    loadNpmStat(packageName).then((stat) => {
      if (!cancelled) setDownloads(stat);
    });
    return () => {
      cancelled = true;
    };
  }, [packageName]);

  return downloads;
}

const linkIcons = {
  external: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
    </svg>
  ),
  repo: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
      <path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.575.106.785-.25.785-.555 0-.274-.01-1-.015-1.963-3.196.695-3.87-1.54-3.87-1.54-.523-1.328-1.276-1.682-1.276-1.682-1.043-.713.08-.699.08-.699 1.153.081 1.76 1.184 1.76 1.184 1.026 1.758 2.69 1.25 3.346.956.104-.743.401-1.25.73-1.538-2.552-.29-5.236-1.276-5.236-5.68 0-1.255.448-2.28 1.183-3.084-.119-.29-.513-1.459.112-3.04 0 0 .966-.31 3.166 1.178a11.02 11.02 0 0 1 2.882-.388c.978.004 1.963.132 2.883.388 2.198-1.488 3.163-1.179 3.163-1.179.626 1.582.232 2.751.114 3.041.737.804 1.182 1.829 1.182 3.084 0 4.415-2.688 5.386-5.248 5.671.413.355.78 1.056.78 2.129 0 1.538-.014 2.777-.014 3.155 0 .308.207.667.79.554A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  ),
  package: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
    >
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  ),
  doc: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M16 13H8M16 17H8M10 9H8" />
    </svg>
  ),
  chart: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
    >
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </svg>
  ),
} as const;

function ProjectLink({
  href,
  label,
  icon,
  variant = "outline",
}: {
  href: string;
  label: string;
  icon: keyof typeof linkIcons;
  variant?: "primary" | "outline";
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={
        variant === "primary" ? "action-link action-link--primary" : "action-link"
      }
    >
      {linkIcons[icon]}
      {label}
    </a>
  );
}

function ProjectLinks({
  project,
  className,
}: {
  project: (typeof config.projects)[number];
  className?: string;
}) {
  return (
    <div className={className} style={{ borderColor: "var(--line)" }}>
      {project.live && (
        <ProjectLink href={project.live} label="Live" icon="external" variant="primary" />
      )}
      {project.url && <ProjectLink href={project.url} label="Code" icon="repo" />}
      {project.docsUrl && (
        <ProjectLink href={project.docsUrl} label="Thesis" icon="doc" />
      )}
      {project.npm && (
        <ProjectLink
          href={`https://www.npmjs.com/package/${project.npm}`}
          label="npm"
          icon="package"
        />
      )}
      {project.pypi && (
        <ProjectLink
          href={`https://pypi.org/project/${project.pypi}/`}
          label="PyPI"
          icon="package"
        />
      )}
      {project.benchmarkUrl && (
        <ProjectLink href={project.benchmarkUrl} label="Benchmark" icon="chart" />
      )}
      {project.links?.map((link) => (
        <ProjectLink
          key={link.label}
          href={link.url}
          label={link.label}
          icon="external"
        />
      ))}
    </div>
  );
}

function StackRow({ stack }: { stack: string[] }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <span className="meta shrink-0" style={{ color: "var(--text-faint)" }}>
        Built with
      </span>
      {stack.map((tech, i) => (
        <span key={tech} className="flex items-center gap-2">
          {i > 0 && (
            <span
              className="h-0.5 w-0.5 rounded-full"
              style={{ background: "var(--text-faint)", opacity: 0.5 }}
            />
          )}
          <span className="tech-tag">{tech}</span>
        </span>
      ))}
    </div>
  );
}

/**
 * A flagship product, shown rather than described: the write-up and a real
 * capture of the shipped product side by side, with a second wide plate
 * underneath. Alternating sides give the two flagship projects different
 * silhouettes instead of two identical cards.
 */
function ProjectFeature({
  project,
  plates,
  flip,
  flagship,
}: {
  project: (typeof config.projects)[number];
  plates: Array<{ figure: Figure; fig: string }>;
  flip: boolean;
  flagship: boolean;
}) {
  const ref = useRef(null);
  const revealed = useReveal(ref, { margin: "-60px" });
  const [primary, secondary] = plates;

  return (
    <motion.article
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={revealed ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`feature${flip ? " feature--flip" : ""}`}
    >
      {/* Signal an absent plate through an attribute rather than :has(): the CSS
          pipeline silently dropped a `:not(:has(...))` selector here. */}
      <div className="feature__grid" data-plated={primary ? "true" : "false"}>
        <div className="feature__copy">
          <div className="mb-4 flex items-center gap-3">
            <span className="section-rule" />
            <span className="meta" style={{ color: "var(--accent-text)" }}>
              {flagship ? "Primary project" : "Product"}
            </span>
          </div>

          <h3
            className="font-display text-3xl lg:text-4xl"
            style={{ color: "var(--text)", letterSpacing: "-0.02em" }}
          >
            {project.name}
          </h3>

          <p
            className="measure mt-5 leading-relaxed"
            style={{ color: "var(--text-muted)" }}
          >
            {project.description}
          </p>

          {project.highlights && (
            <ul className="mt-6 space-y-2.5">
              {project.highlights.map((h) => (
                <li
                  key={h}
                  className="flex items-start gap-2.5 text-sm leading-relaxed"
                  style={{ color: "var(--text)" }}
                >
                  <span
                    className="mt-2 h-1 w-1 shrink-0 rounded-full"
                    style={{ background: "var(--accent)" }}
                  />
                  {h}
                </li>
              ))}
            </ul>
          )}

          <StackRow stack={project.stack} />

          <ProjectLinks
            project={project}
            className="mt-7 flex flex-wrap items-center gap-2.5 border-t pt-6"
          />
        </div>

        {primary && (
          <div className="feature__figure">
            <Plate figure={primary.figure} fig={primary.fig} />
          </div>
        )}
      </div>

      {secondary && (
        <div className="feature__wide">
          <Plate figure={secondary.figure} fig={secondary.fig} />
        </div>
      )}
    </motion.article>
  );
}

function ProjectCard({
  project,
  index,
  wide,
}: {
  project: (typeof config.projects)[number];
  index: number;
  wide?: boolean;
}) {
  const downloads = useNpmDownloads(project.npm);
  const ref = useRef(null);
  const revealed = useReveal(ref);

  return (
    <motion.div
      ref={ref}
      // `wide` keeps an odd trailing card from leaving a hole in the 2-column grid.
      className={wide ? "sm:col-span-2" : ""}
      initial={{ opacity: 0, y: 24 }}
      animate={revealed ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay: (index % 2) * 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <SpotlightCard className="flex h-full flex-col p-7">
        <div className="flex min-h-full flex-col">
          <div className="mb-4">
            <h3
              className="font-display text-2xl"
              style={{ color: "var(--text)", letterSpacing: "-0.01em" }}
            >
              {project.name}
            </h3>
          </div>

          <p
            className="measure mb-5 leading-relaxed"
            style={{ color: "var(--text-muted)" }}
          >
            {project.description}
          </p>

          <div className="mt-auto">
            {downloads && (
              <p
                className="mb-4 flex items-center gap-2 font-mono text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                <span
                  className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: "var(--accent)" }}
                />
                {downloads.weekly.toLocaleString()}/week
                <span style={{ color: "var(--text-faint)" }}>&middot;</span>
                {downloads.total.toLocaleString()} downloads total
              </p>
            )}
            <StackRow stack={project.stack} />
            <ProjectLinks
              project={project}
              className="flex flex-wrap items-center gap-2.5 border-t pt-5"
            />
          </div>
        </div>
      </SpotlightCard>
    </motion.div>
  );
}

export function Projects({ anchor, index, title = "Selected Work" }: SectionProps) {
  const featuredProjects = config.projects.filter((p) => p.featured);
  const otherProjects = config.projects.filter((p) => !p.featured);

  // Plates are numbered in reading order. Fig. 01 is the hero portrait, so the
  // first product plate is Fig. 02 — numbering stays stable as long as the
  // projects keep their config order.
  let counter = 1;
  const numbered = config.projects.map((p) => ({
    name: p.name,
    plates: (p.figures ?? []).map((figure) => ({
      figure,
      fig: String(++counter).padStart(2, "0"),
    })),
  }));
  const platesFor = (name: string) => numbered.find((n) => n.name === name)?.plates ?? [];

  return (
    <section className="section-shell section-shell--loose" id={anchor}>
      <SectionHeader index={index} title={title} kicker="Projects & Builds" />

      {featuredProjects.length > 0 && (
        <div>
          {featuredProjects.map((project, i) => (
            <ProjectFeature
              key={project.name}
              project={project}
              plates={platesFor(project.name)}
              flip={i % 2 === 1}
              flagship={i === 0}
            />
          ))}
        </div>
      )}

      {otherProjects.length > 0 && (
        <div className="mt-14 grid gap-5 sm:grid-cols-2">
          {otherProjects.map((project, i) => (
            <ProjectCard
              key={project.name}
              project={project}
              index={i}
              wide={otherProjects.length % 2 === 1 && i === otherProjects.length - 1}
            />
          ))}
        </div>
      )}
    </section>
  );
}
