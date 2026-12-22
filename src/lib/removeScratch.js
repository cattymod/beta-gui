export function removeScratch() {
  const studioId = localStorage.getItem('cattymod:studioview') || '51500179';
  const clean = () => {
    document.querySelectorAll('*').forEach((el) => {
      if (!el.isConnected) return;

      const classes = [...el.classList];

      const shouldRemove = classes.some((className) =>
        className.startsWith('project-input_input_') ||
        className.startsWith('studioview') ||
        className.startsWith('featured-projects_')
      );

      if (shouldRemove) {
        const hasExploreLink =
          el.matches('a[href="https://cattymod.app/explore"]') ||
          el.querySelector('a[href="https://cattymod.app/explore"]');

        if (!hasExploreLink) {
          el.remove();
        }
      }
    });

    // Remove the Scratch studio link using the selected studio ID
    document.querySelectorAll(
      `a[target="_blank"][rel="noopener noreferrer"][href="https://scratch.mit.edu/studios/${studioId}/"]`
    ).forEach((el) => el.remove());

    // Remove Idea Generator
    document.querySelectorAll(
      'a[href="https://studio.cattymod.app/#1334179304"]'
    ).forEach((el) => el.remove());
  };

  // Clean existing elements
  clean();

  // Keep removing dynamically added or modified elements
  const observer = new MutationObserver(clean);

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'href', 'target', 'rel'],
  });

  // Return a function to stop removal
  return () => observer.disconnect();
}
