// ============================================================================
// INITIALISATION LENIS
// ============================================================================

// Créer l'instance Lenis pour le smooth scroll
const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
});

// Synchroniser Lenis avec GSAP
lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
});

gsap.ticker.lagSmoothing(0);

// Enregistrer ScrollTrigger
gsap.registerPlugin(ScrollTrigger);


// ============================================================================
// STEP SCROLL LOGIC
// ============================================================================

const stepSection = document.querySelector('.step-section');
const stepWrapper = document.querySelector('.step-wrapper');

if (stepSection && stepWrapper) {

    // Configuration
    const totalSteps = 4; // Nombre d'étapes
    let currentStep = 1;
    let busy = true; // Bloque les interactions au démarrage
    const busyTime = 750; // Temps de blocage entre chaque changement (ms)
    let stepSizePx = 0; // Taille en pixels d'une étape
    let isOut = true; // True = on est sorti de la zone

    // ========================================
    // FONCTIONS UTILITAIRES
    // ========================================

    // Appliquer une étape (ajouter la classe CSS)
    const applyStep = (step) => {
        const clamped = Math.min(Math.max(step, 1), totalSteps);

        // Retirer toutes les classes active-step--*
        for (let i = 1; i <= totalSteps; i++) {
            stepSection.classList.remove(`active-step--${i}`);
        }

        // Ajouter la classe de l'étape active
        stepSection.classList.add(`active-step--${clamped}`);
        currentStep = clamped;

        console.log(`📍 Étape active: ${currentStep}/${totalSteps}`);
    };

    // Débloquer les interactions
    const release = () => {
        busy = false;
        console.log('🔓 Interactions débloquées');
    };

    // Scroller vers une étape spécifique
    const moveToStep = (step) => {
        if (step === currentStep || stepSizePx === 0) return;

        applyStep(step);

        // Calculer la position de scroll pour cette étape
        const marginBlockScroll = 20;
        if (step === 1) {
            trigger.scroll(trigger.start + ((step - 1) * stepSizePx + marginBlockScroll));
        } else {
            trigger.scroll(trigger.start + ((step - 1) * stepSizePx - marginBlockScroll));
        }
    };

    // Gérer la sortie de la zone (haut ou bas)
    const scrollToEdge = (edge) => {
        console.log(`🚪 Sortie par ${edge === 'end' ? 'le BAS' : 'le HAUT'}`);

        busy = true;

        // Après un délai, réactiver Lenis et marquer comme sorti
        setTimeout(() => {
            isOut = true;
            lenis.start();
            busy = false;
            console.log('✅ Lenis redémarré, zone quittée');
        }, busyTime);
    };

    // Gérer le changement d'étape (direction: 1 = bas, -1 = haut)
    const handleSlideChange = (direction) => {
        if (busy || !trigger.isActive) return false;

        console.log(`🔄 Changement demandé: direction ${direction > 0 ? 'BAS' : 'HAUT'}`);

        // ========================================
        // SORTIE PAR LE BAS (END)
        // ========================================

        // Avant-dernière étape: passer à la dernière et préparer la sortie
        if (direction > 0 && currentStep === totalSteps - 1) {
            moveToStep(currentStep + direction);
            scrollToEdge('end');
            return;
        }

        // Dernière étape: sortir directement
        if (direction > 0 && currentStep === totalSteps) {
            scrollToEdge('end');
            return;
        }

        // ========================================
        // SORTIE PAR LE HAUT (START)
        // ========================================

        // Deuxième étape: revenir à la première et préparer la sortie
        if (direction < 0 && currentStep === 2) {
            moveToStep(currentStep + direction);
            scrollToEdge('start');
            return;
        }

        // Première étape: sortir directement
        if (direction < 0 && currentStep === 1) {
            scrollToEdge('start');
            return;
        }

        // ========================================
        // CHANGEMENT NORMAL D'ÉTAPE
        // ========================================

        busy = true;
        setTimeout(release, busyTime);
        moveToStep(currentStep + direction);

        return true;
    };

    // ========================================
    // SCROLLTRIGGER
    // ========================================

    const trigger = ScrollTrigger.create({
        trigger: stepSection,
        start: 'top top',
        end: () => {
            // Calculer la hauteur totale nécessaire pour toutes les étapes
            const h = stepWrapper.getBoundingClientRect().height || window.innerHeight;
            return `+=${Math.max(0, (totalSteps - 1) * h)}`;
        },
        pin: stepWrapper, // Fixer le wrapper pendant le scroll
        pinSpacing: true, // Créer l'espace nécessaire
        scrub: true,
        // markers: true, // Décommenter pour voir les markers de debug

        // Quand on entre/sort de la zone
        onToggle: (self) => {
            if (self.isActive) {
                console.log('🟢 ENTRÉE dans la zone step-scroll');

                // Stopper Lenis
                lenis.stop();

                // Bloquer temporairement les interactions
                busy = true;
                isOut = false;
                setTimeout(release, busyTime);

            } else {
                console.log('🔴 SORTIE de la zone step-scroll');

                // Redémarrer Lenis
                lenis.start();
                busy = true;
            }
        },

        // Recalculer la taille des étapes
        onRefresh: (self) => {
            const span = self.end - self.start;
            stepSizePx = totalSteps > 1 ? span / (totalSteps - 1) : 0;
            console.log('🔄 Refresh: stepSizePx =', stepSizePx);
        }
    });

    // ========================================
    // EVENT LISTENER: MOLETTE
    // ========================================

    const deltaMin = 20; // Seuil minimum de déplacement de la molette

    const onWheel = (event) => {
        // Si on est sorti de la zone, ne rien faire
        if (isOut) return;

        // Si busy ou trigger inactif, ne rien faire
        if (busy || !trigger.isActive) return;

        // Vérifier que le mouvement de molette est suffisant
        if (Math.abs(event.deltaY) < deltaMin) return;

        // Déterminer la direction (1 = bas, -1 = haut)
        const dir = event.deltaY > 0 ? 1 : -1;

        // Gérer le changement d'étape
        handleSlideChange(dir);
    };

    // ========================================
    // INITIALISATION
    // ========================================

    // Appliquer la première étape
    applyStep(1);

    // Écouter les événements de molette
    stepWrapper.addEventListener('wheel', onWheel, { passive: false });

    console.log('✅ Step scroll initialisé avec', totalSteps, 'étapes');
}
