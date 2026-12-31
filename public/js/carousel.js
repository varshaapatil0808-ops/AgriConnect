// AgriConnect - High-Performance Auto-Moving Carousel Engine
// Developer: Varsha Patil

class AutoCarousel {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.options = {
      interval: options.interval || 5000,
      autoplay: options.autoplay !== false,
      showProgressBar: options.showProgressBar !== false,
      pauseOnHover: options.pauseOnHover !== false,
      ...options
    };

    this.track = this.container.querySelector('.carousel-track');
    this.slides = Array.from(this.container.querySelectorAll('.carousel-slide'));
    this.dots = Array.from(this.container.querySelectorAll('.carousel-dot'));
    this.prevBtn = this.container.querySelector('.carousel-prev');
    this.nextBtn = this.container.querySelector('.carousel-next');
    this.progressBar = this.container.querySelector('.carousel-progress-bar');

    this.currentIndex = 0;
    this.timer = null;
    this.progressTimer = null;
    this.progressStartTime = null;
    this.isPaused = false;
    this.touchStartX = 0;
    this.touchEndX = 0;

    this.init();
  }

  init() {
    if (this.slides.length <= 1) return;

    this.updateUI();

    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', () => {
        this.prev();
        this.resetAutoplay();
      });
    }

    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', () => {
        this.next();
        this.resetAutoplay();
      });
    }

    this.dots.forEach((dot, index) => {
      dot.addEventListener('click', () => {
        this.goTo(index);
        this.resetAutoplay();
      });
    });

    if (this.options.pauseOnHover) {
      this.container.addEventListener('mouseenter', () => this.pause());
      this.container.addEventListener('mouseleave', () => this.resume());
    }

    // Touch swipe support
    this.container.addEventListener('touchstart', (e) => {
      this.touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    this.container.addEventListener('touchend', (e) => {
      this.touchEndX = e.changedTouches[0].screenX;
      this.handleSwipe();
    }, { passive: true });

    if (this.options.autoplay) {
      this.startAutoplay();
    }
  }

  handleSwipe() {
    const diff = this.touchStartX - this.touchEndX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) this.next();
      else this.prev();
      this.resetAutoplay();
    }
  }

  goTo(index) {
    this.currentIndex = (index + this.slides.length) % this.slides.length;
    this.updateUI();
  }

  next() {
    this.goTo(this.currentIndex + 1);
  }

  prev() {
    this.goTo(this.currentIndex - 1);
  }

  updateUI() {
    if (this.track) {
      this.track.style.transform = `translateX(-${this.currentIndex * 100}%)`;
    }

    this.slides.forEach((slide, idx) => {
      if (idx === this.currentIndex) {
        slide.classList.remove('opacity-0', 'pointer-events-none');
        slide.classList.add('opacity-100');
      } else {
        slide.classList.add('opacity-0', 'pointer-events-none');
        slide.classList.remove('opacity-100');
      }
    });

    this.dots.forEach((dot, idx) => {
      if (idx === this.currentIndex) {
        dot.classList.add('bg-white', 'w-8');
        dot.classList.remove('bg-white/50', 'w-2.5');
      } else {
        dot.classList.remove('bg-white', 'w-8');
        dot.classList.add('bg-white/50', 'w-2.5');
      }
    });
  }

  startAutoplay() {
    this.progressStartTime = Date.now();
    this.timer = setInterval(() => {
      if (!this.isPaused) {
        this.next();
        this.progressStartTime = Date.now();
      }
    }, this.options.interval);

    if (this.progressBar && this.options.showProgressBar) {
      this.animateProgress();
    }
  }

  animateProgress() {
    const update = () => {
      if (!this.isPaused && this.progressBar) {
        const elapsed = Date.now() - this.progressStartTime;
        const pct = Math.min(100, (elapsed / this.options.interval) * 100);
        this.progressBar.style.width = `${pct}%`;
      }
      this.progressTimer = requestAnimationFrame(update);
    };
    this.progressTimer = requestAnimationFrame(update);
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    this.isPaused = false;
    this.progressStartTime = Date.now();
  }

  resetAutoplay() {
    clearInterval(this.timer);
    cancelAnimationFrame(this.progressTimer);
    if (this.progressBar) this.progressBar.style.width = '0%';
    this.startAutoplay();
  }
}

window.AutoCarousel = AutoCarousel;
