import { Link } from "react-router-dom";
import { Home, ScanSearch } from "lucide-react";
import { Button, ComicPanel, Empty, H1 } from "@devbrock/comic-ui";

export function NotFoundPage() {
  return (
    <div className="cinova-enter mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <ComicPanel variant="thick" className="bg-card p-4 sm:p-8">
        <H1 className="text-center text-6xl sm:text-7xl">
          <span className="cinova-highlight">Panel not found!</span>
        </H1>
        <Empty
          className="mt-4"
          title="This page is outside the story so far."
          description="The address may be mistyped, or the page has moved. Head back to the decoder or explore company intelligence."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="hero">
                <Link to="/">
                  <Home className="h-4 w-4" aria-hidden="true" /> Home
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/decoder">
                  <ScanSearch className="h-4 w-4" aria-hidden="true" /> Open the decoder
                </Link>
              </Button>
            </div>
          }
        />
      </ComicPanel>
    </div>
  );
}
