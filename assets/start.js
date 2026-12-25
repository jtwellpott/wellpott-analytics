// Hebt in der Themenleiste das Thema hervor, das gerade zu sehen ist.
{
  const leiste = document.querySelector(".faelle .themen-leiste");
  const links = new Map([...leiste.querySelectorAll("a")].map((a) => [a.hash.slice(1), a]));
  const beobachter = new IntersectionObserver((eintraege) => {
    for (const { target, isIntersecting } of eintraege) {
      if (isIntersecting) links.get(target.id).setAttribute("aria-current", "true");
      else links.get(target.id).removeAttribute("aria-current");
    }
  }, { rootMargin: "-45% 0px -55% 0px" });
  for (const id of links.keys()) beobachter.observe(document.getElementById(id));
}
