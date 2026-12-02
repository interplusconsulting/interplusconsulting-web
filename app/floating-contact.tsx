'use client';

import { useEffect, useState } from 'react';
import LineContact from './line-contact';

export default function FloatingContact() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let pastHero = false;
    let footerInView = false;

    const sync = () => setVisible(pastHero && !footerInView);

    const onScroll = () => {
      const hero = document.querySelector('.hero');
      const threshold = hero ? Math.min(hero.getBoundingClientRect().height * 0.55, 420) : 220;
      pastHero = window.scrollY > threshold;
      sync();
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const targets = [document.querySelector('footer.site-footer'), document.querySelector('#contact')].filter(Boolean) as Element[];
    let observer: IntersectionObserver | null = null;
    if (targets.length && typeof IntersectionObserver !== 'undefined') {
      const intersecting = new Set<Element>();
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) intersecting.add(entry.target);
          else intersecting.delete(entry.target);
        }
        footerInView = intersecting.size > 0;
        sync();
      }, { threshold: 0.05 });
      targets.forEach(el => observer!.observe(el));
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer?.disconnect();
    };
  }, []);

  return <div className={`floating-contact${visible ? ' is-visible' : ''}`} aria-label="ช่องทางติดต่อด่วน" aria-hidden={!visible || undefined}>
    <a className="floating-consult" href="#contact" tabIndex={visible ? undefined : -1}>ปรึกษาฟรี</a>
    <LineContact className="floating-line"><span>LINE</span>แชทผ่าน LINE</LineContact>
  </div>;
}
