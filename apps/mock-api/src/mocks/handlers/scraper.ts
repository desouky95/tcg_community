import { http, HttpResponse } from "msw";

const job = {
  id: "scrape-job-1",
  status: "queued",
  collections: ["panini-world-cup-2026"],
  createdAt: "2026-10-19T10:00:00.000Z",
  progress: { completed: 0, total: 1 },
};
const adminJobs: { id: string; createdAt: string; startedAt: number }[] = [];

async function startJob({ request }: { request: Request }) {
  const body = (await request.json()) as { collections?: string[] };
  return HttpResponse.json(
    { data: { ...job, collections: body.collections ?? job.collections } },
    { status: 202 },
  );
}

export const scraperHandlers = [
  http.get("*/api/v1/scrapper/collections", () =>
    HttpResponse.json({
      data: [
        {
          key: "panini-world-cup-2026",
          source: "laststicker",
          url: "https://www.laststicker.com/",
          enabled: true,
          type: "checklist",
        },
      ],
    }),
  ),
  http.get("*/api/v1/admin/scrapper/done", () => HttpResponse.json({
    data: adminJobs.map(({ id, createdAt, startedAt }) => ({
      job: {
        name: id,
        parentPath: "",
        createdAt,
        status: Date.now() - startedAt < 5000 ? "running" : "completed",
      },
      collections: [],
    })),
  })),
  http.post("*/api/v1/admin/scrapper/jobs", () => {
    const id = crypto.randomUUID();
    const startedAt = Date.now();
    const createdAt = new Date(startedAt).toISOString();
    adminJobs.unshift({ id, createdAt, startedAt });
    return HttpResponse.json({ data: { ...job, id, createdAt } }, { status: 202 });
  }),
  http.get("*/api/v1/scrapper/done", () => HttpResponse.json({ data: [] })),
  http.post("*/api/v1/scrapper/jobs", startJob),
  http.get("*/api/v1/scrapper/jobs/:jobId", ({ params }) =>
    HttpResponse.json({ data: { ...job, id: String(params.jobId) } }),
  ),
];
