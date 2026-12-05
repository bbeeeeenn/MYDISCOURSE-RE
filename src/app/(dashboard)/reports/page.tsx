import { roomsPage } from "@/constants";
import { getMonthlyRoomUtilization } from "@/data-access-layer/reports/monthlyRoomUtilization";
import { getPhilippineToday } from "@/lib/date";
import restrict from "@/lib/restrict";
import ReportsDashboard from "./_components/ReportsDashboard";
import { Suspense } from "react";

type ReportsSearchParams = {
   month?: string | string[];
   report?: string | string[];
};

function parseMonth(value: string | string[] | undefined) {
   if (typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
      const [year, month] = value.split("-").map(Number);
      return { value, year, month };
   }

   const fallbackMonth = getPhilippineToday().slice(0, 7);
   const [year, month] = fallbackMonth.split("-").map(Number);
   return { value: fallbackMonth, year, month };
}

async function Suspended({
   searchParams,
}: {
   searchParams: Promise<ReportsSearchParams>;
}) {
   await restrict(["ADMIN", "STAFF"], roomsPage);

   const params = await searchParams;
   const month = parseMonth(params.month);
   const isMonthlyReport = params.report === "monthly-room-utilization";
   const report = isMonthlyReport
      ? await getMonthlyRoomUtilization(month.year, month.month)
      : undefined;

   return <ReportsDashboard month={month.value} report={report} />;
}

function ReportsFallback() {
   return (
      <div
         className="min-h-[calc(100vh-3.5rem)] animate-pulse bg-gray-50 p-4 pb-12 sm:p-8"
         aria-busy="true"
         aria-label="Loading reports"
      >
         <div className="mx-auto max-w-6xl">
            <header>
               <div className="h-4 w-20 rounded bg-gray-200" />
               <div className="mt-2 h-9 w-48 rounded bg-gray-200" />
               <div className="mt-2 h-4 w-80 max-w-full rounded bg-gray-200" />
            </header>
            <main className="mt-8">
               <div className="h-7 w-48 rounded bg-gray-200" />
               <div className="mt-4 h-24 rounded-xl border border-gray-200 bg-white" />
               <div className="mt-4 h-10 w-32 rounded-md bg-gray-200" />

               <section className="mt-10">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                     <div>
                        <div className="h-4 w-24 rounded bg-gray-200" />
                        <div className="mt-2 h-8 w-64 rounded bg-gray-200" />
                     </div>
                     <div className="h-16 w-56 rounded-lg border border-gray-200 bg-white" />
                  </div>
                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                     <div className="h-28 rounded-xl border border-gray-200 bg-white" />
                     <div className="h-28 rounded-xl border border-gray-200 bg-white" />
                     <div className="h-28 rounded-xl border border-gray-200 bg-white" />
                  </div>
                  <div className="mt-5 h-72 rounded-xl border border-gray-200 bg-white" />
               </section>
            </main>
         </div>
      </div>
   );
}

export default async function ReportsPage({
   searchParams,
}: {
   searchParams: Promise<ReportsSearchParams>;
}) {
   return (
      <Suspense fallback={<ReportsFallback />}>
         <Suspended searchParams={searchParams} />
      </Suspense>
   );
}
