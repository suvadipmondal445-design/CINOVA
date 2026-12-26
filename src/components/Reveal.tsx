import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type RevealVariant = "up" | "left" | "right" | "zoom";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Delay in milliseconds before the reveal transition starts. */
  delay?: number;
  variant?: RevealVariant;
  id?: string;
}

/**
 * Reveals its children with a short slide/fade when they scroll into view.
 * Motion is defined in index.css and disabled for prefers-reduced-motion.
 */
export function Reveal({ children, className = "", delay = 0, variant = "up", id }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduceMotion =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      // Trigger when the top of the element enters the viewport. threshold 0 also
      // works for very tall panels that can never show a percentage of themselves.
      { threshold: 0, rootMargin: "0px 0px -48px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const style = { "--cinova-delay": `${delay}ms` } as CSSProperties;

  return (
    <div
      ref={ref}
      id={id}
      style={style}
      data-variant={variant}
      className={`cinova-reveal ${visible ? "is-visible" : ""} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
