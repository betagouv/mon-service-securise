$(() => {
  const $consentement = $('#consentement-matomo');

  const modifieLabelConsentement = () => {
    const optOutMatomo = localStorage.getItem('optOutMatomo') === 'true';
    $consentement.attr(
      'label',
      optOutMatomo
        ? 'Vous n’êtes actuellement pas suivi(e). Cochez cette case pour ne plus être exclu(e).'
        : 'Vous êtes suivi(e) de manière anonyme. Décochez cette case pour vous exclure du suivi.'
    );
  };

  const chargeEtatInitial = () => {
    const optOutMatomo = localStorage.getItem('optOutMatomo') === 'true';
    $consentement.prop('checked', !optOutMatomo);
    modifieLabelConsentement();
  };

  $consentement.on('valuechanged', ({ originalEvent }) => {
    const estCoche = originalEvent.detail;
    localStorage.setItem('optOutMatomo', !estCoche);
    modifieLabelConsentement();
  });

  chargeEtatInitial();
});
