import ReactMarkdown from "react-markdown";

type Props = {
  report: string;
};

export default function ReportViewer({ report }: Props) {
  return (
    <div className="markdown max-w-none">
      <ReactMarkdown>
        {typeof report === "string"
          ? report || "Your generated report will appear here once the research run completes."
          : typeof report === "object" && report !== null
            ? (report as any).text || JSON.stringify(report)
            : ""}
      </ReactMarkdown>
    </div>
  );
}
