import { useEffect } from 'react';

/**
 * Custom hook to initialize IntersectionObserver for elements with `.scroll-reveal` or `.reveal-stagger`
 * Automatically applies `.is-visible` when elements scroll into view.
 */
export function useScrollAnimation() {
  useEffect(() => {
    const observerOptions: IntersectionObserverInit = {
      root: null,
      rootMargin: '0px 0px -60px 0px',
      threshold: 0.1,
    };

    const handleIntersection: IntersectionObserverCallback = (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          // Once animated in, unobserve to keep performance 60fps
          observer.unobserve(entry.target);
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, observerOptions);

    // Query all reveal elements
    const revealElements = document.querySelectorAll('.scroll-reveal, .stagger-child');
    revealElements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, []);
}
