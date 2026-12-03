// The Fourier triangle: the gallery circles and the two experiments link to one another.
export function fourierLinks(current='lab',lang='fr'){
  const en=lang==='en';
  const links=[['gallery','#gallery/fourier',en?'See the circles draw Madagascar':'Voir les cercles dessiner Madagascar'],['lab','#lab/fourier-series',en?'Experiment with waves':'Expérimenter avec les ondes'],['drawing','#lab/fourier-drawing',en?'Trace an outline':'Reconstruire un contour']];
  return `<nav class="fourier-triangle" aria-label="${en?'Fourier: beauty and experiment':'Fourier : beauté et expérimentation'}">${links.filter(([id])=>id!==current).map(([,href,title])=>`<a class="secondary" href="${href}">${title} →</a>`).join('')}</nav>`;
}
