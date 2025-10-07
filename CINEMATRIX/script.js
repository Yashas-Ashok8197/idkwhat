document.addEventListener('DOMContentLoaded', () => {
    // ... (existing header and carousel JS code) ...

    // Header Scroll Effect
    const header = document.getElementById('main-header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 0) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Search Bar Toggle
    const searchBtn = document.querySelector('.search-btn');
    const searchInput = document.querySelector('.search-input');

    searchBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        searchInput.classList.toggle('active');
        if (searchInput.classList.contains('active')) {
            searchInput.focus();
        } else {
            searchInput.value = '';
        }
    });

    document.addEventListener('click', (event) => {
        if (!searchBtn.contains(event.target) && !searchInput.contains(event.target)) {
            searchInput.classList.remove('active');
            searchInput.value = '';
        }
    });


    // Carousel Functionality (remains the same)
    const carouselContainers = document.querySelectorAll('.carousel-container');

    carouselContainers.forEach(container => {
        const carouselItems = container.querySelector('.carousel-items');
        const leftArrow = container.querySelector('.left-arrow');
        const rightArrow = container.querySelector('.right-arrow');

        const scrollCarousel = (direction) => {
            const itemWidth = carouselItems.querySelector('.card').offsetWidth + 10;
            const scrollAmount = itemWidth * 3;

            if (direction === 'left') {
                carouselItems.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
            } else {
                carouselItems.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            }
        };

        leftArrow.addEventListener('click', () => scrollCarousel('left'));
        rightArrow.addEventListener('click', () => scrollCarousel('right'));

        const updateArrowVisibility = () => {
            if (carouselItems.scrollLeft === 0) {
                leftArrow.style.opacity = '0';
            } else {
                leftArrow.style.opacity = '1';
            }

            const maxScrollLeft = carouselItems.scrollWidth - carouselItems.clientWidth;
            if (carouselItems.scrollLeft >= maxScrollLeft - 1) {
                rightArrow.style.opacity = '0';
            } else {
                rightArrow.style.opacity = '1';
            }
        };

        updateArrowVisibility();
        carouselItems.addEventListener('scroll', updateArrowVisibility);
        window.addEventListener('resize', updateArrowVisibility);
    });


    // Movie Upload Feature (Client-Side Simulation - remains the same)
    const uploadForm = document.getElementById('upload-form');
    const fileInput = document.getElementById('file-upload');
    const fileNameSpan = document.getElementById('file-name');
    const uploadStatus = document.getElementById('upload-status');
    const progressBarContainer = document.getElementById('progress-bar-container');
    const progressBar = document.getElementById('progress-bar');

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            fileNameSpan.textContent = fileInput.files[0].name;
        } else {
            fileNameSpan.textContent = 'No file chosen';
        }
    });

    uploadForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const title = document.getElementById('title').value;
        const description = document.getElementById('description').value;
        const genre = document.getElementById('genre').value;
        const file = fileInput.files[0];

        if (!title || !description || !genre || !file) {
            showStatus('Please fill all fields and select a file.', 'error');
            return;
        }

        showStatus('Starting upload...', '');
        progressBarContainer.style.display = 'block';
        progressBar.style.width = '0%';

        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.floor(Math.random() * 10) + 5;
            if (progress > 100) progress = 100;
            progressBar.style.width = `${progress}%`;

            if (progress === 100) {
                clearInterval(interval);
                setTimeout(() => {
                    showStatus('Upload complete! Processing video...', 'success');
                    progressBarContainer.style.display = 'none';
                    resetUploadForm();
                }, 1000);
            }
        }, 300);
    });

    function showStatus(message, type) {
        uploadStatus.textContent = message;
        uploadStatus.className = 'upload-status ' + type;
        uploadStatus.style.display = 'block';
        if (type !== 'error') {
            setTimeout(() => {
                uploadStatus.style.display = 'none';
            }, 5000);
        }
    }

    function resetUploadForm() {
        uploadForm.reset();
        fileNameSpan.textContent = 'No file chosen';
        progressBar.style.width = '0%';
        progressBarContainer.style.display = 'none';
    }


    // NEW: Video Player Logic (using hls.js)
    const videoPlayerModal = document.getElementById('video-player-modal');
    const mainVideoPlayer = document.getElementById('main-video-player');
    const closePlayerBtn = document.querySelector('.close-player-btn');
    const playButtons = document.querySelectorAll('.play-btn, .card-play-btn'); // Select all play buttons

    // Custom controls elements
    const playPauseBtn = document.getElementById('play-pause-btn');
    const muteBtn = document.getElementById('mute-btn');
    const volumeSlider = document.getElementById('volume-slider');
    const currentTimeSpan = document.getElementById('current-time');
    const durationTimeSpan = document.getElementById('duration-time');
    const seekBarBg = document.querySelector('.player-seek-bar-bg');
    const seekBarProgress = document.querySelector('.player-seek-bar-progress');
    const seekHandle = document.querySelector('.player-seek-handle');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    const controlsOverlay = document.querySelector('.player-controls-overlay');

    let hls = null; // Variable to hold hls.js instance

    // Function to format time
    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    }

    // Open Player Logic
    playButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            event.preventDefault();
            const videoSrc = button.dataset.videoSrc; // Get video source from data attribute

            if (!videoSrc) {
                console.error("No video source defined for this button.");
                return;
            }

            videoPlayerModal.classList.add('active');
            document.body.style.overflow = 'hidden'; // Prevent scrolling background

            // Initialize hls.js
            if (Hls.isSupported()) {
                if (hls) { // If hls instance already exists, destroy it
                    hls.destroy();
                }
                hls = new Hls();
                hls.loadSource(videoSrc);
                hls.attachMedia(mainVideoPlayer);
                hls.on(Hls.Events.MANIFEST_PARSED, function() {
                    mainVideoPlayer.play();
                    playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
                });
                hls.on(Hls.Events.ERROR, function (event, data) {
                    console.error('HLS.js error:', data);
                    if (data.fatal) {
                        switch(data.type) {
                            case Hls.ErrorTypes.NETWORK_ERROR:
                                hls.startLoad(); // Try to recover network error
                                break;
                            case Hls.ErrorTypes.MEDIA_ERROR:
                                hls.recoverMediaError(); // Try to recover media error
                                break;
                            default:
                                hls.destroy(); // Fatal error, cannot recover
                                break;
                        }
                    }
                });
            } else if (mainVideoPlayer.canPlayType('application/vnd.apple.mpegurl')) {
                // Native HLS support (Safari, iOS)
                mainVideoPlayer.src = videoSrc;
                mainVideoPlayer.addEventListener('loadedmetadata', () => {
                    mainVideoPlayer.play();
                    playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
                });
            } else {
                alert('Your browser does not support HLS streaming.');
            }
            mainVideoPlayer.volume = volumeSlider.value; // Set initial volume
        });
    });

    // Close Player Logic
    closePlayerBtn.addEventListener('click', () => {
        videoPlayerModal.classList.remove('active');
        document.body.style.overflow = 'auto'; // Restore scrolling
        if (mainVideoPlayer) {
            mainVideoPlayer.pause();
            mainVideoPlayer.src = ''; // Clear video source
            if (hls) {
                hls.destroy(); // Clean up hls.js instance
                hls = null;
            }
        }
    });

    // --- Custom Player Controls ---
    // Play/Pause
    playPauseBtn.addEventListener('click', () => {
        if (mainVideoPlayer.paused || mainVideoPlayer.ended) {
            mainVideoPlayer.play();
            playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
        } else {
            mainVideoPlayer.pause();
            playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
        }
    });

    // Update progress bar and time
    mainVideoPlayer.addEventListener('timeupdate', () => {
        const currentTime = mainVideoPlayer.currentTime;
        const duration = mainVideoPlayer.duration;

        currentTimeSpan.textContent = formatTime(currentTime);

        if (isFinite(duration) && duration > 0) {
            durationTimeSpan.textContent = formatTime(duration);
            const progressPercent = (currentTime / duration) * 100;
            seekBarProgress.style.width = `${progressPercent}%`;
            seekHandle.style.left = `${progressPercent}%`;
        }
    });

    // Set duration when metadata is loaded (for non-HLS streams)
    mainVideoPlayer.addEventListener('loadedmetadata', () => {
        if (isFinite(mainVideoPlayer.duration)) {
            durationTimeSpan.textContent = formatTime(mainVideoPlayer.duration);
        }
    });

    // Mute/Unmute
    muteBtn.addEventListener('click', () => {
        mainVideoPlayer.muted = !mainVideoPlayer.muted;
        muteBtn.innerHTML = mainVideoPlayer.muted ? '<i class="fas fa-volume-mute"></i>' : '<i class="fas fa-volume-up"></i>';
        volumeSlider.value = mainVideoPlayer.muted ? 0 : mainVideoPlayer.volume;
    });

    // Volume Slider
    volumeSlider.addEventListener('input', () => {
        mainVideoPlayer.volume = volumeSlider.value;
        mainVideoPlayer.muted = (volumeSlider.value === 0);
        muteBtn.innerHTML = mainVideoPlayer.muted ? '<i class="fas fa-volume-mute"></i>' : '<i class="fas fa-volume-up"></i>';
    });
    // Set initial volume slider value
    volumeSlider.value = mainVideoPlayer.volume;


    // Seek Bar interaction
    let isSeeking = false;
    seekBarBg.addEventListener('mousedown', (e) => {
        isSeeking = true;
        updateSeek(e);
    });
    document.addEventListener('mousemove', (e) => {
        if (isSeeking) {
            updateSeek(e);
        }
    });
    document.addEventListener('mouseup', () => {
        isSeeking = false;
    });

    function updateSeek(e) {
        const rect = seekBarBg.getBoundingClientRect();
        let clickX = e.clientX - rect.left;
        if (clickX < 0) clickX = 0;
        if (clickX > rect.width) clickX = rect.width;

        const seekPercent = clickX / rect.width;
        if (isFinite(mainVideoPlayer.duration)) {
            mainVideoPlayer.currentTime = mainVideoPlayer.duration * seekPercent;
        }
        seekBarProgress.style.width = `${seekPercent * 100}%`;
        seekHandle.style.left = `${seekPercent * 100}%`;
    }

    // Fullscreen Toggle
    fullscreenBtn.addEventListener('click', () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            mainVideoPlayer.requestFullscreen();
        }
    });

    // Handle when video ends
    mainVideoPlayer.addEventListener('ended', () => {
        playPauseBtn.innerHTML = '<i class="fas fa-redo"></i>'; // Change to replay icon
    });

    // --- Overlay Auto-Hide/Show (like Netflix) ---
    let controlsTimeout;
    const hideControls = () => {
        controlsOverlay.classList.remove('active');
    };
    const showControls = () => {
        controlsOverlay.classList.add('active');
        clearTimeout(controlsTimeout);
        controlsTimeout = setTimeout(hideControls, 3000); // Hide after 3 seconds
    };

    // Show controls on mouse move within player
    mainVideoPlayer.addEventListener('mousemove', showControls);
    controlsOverlay.addEventListener('mousemove', showControls); // Keep controls visible if interacting with them

    // Initial show, then hide
    showControls();


    // Keyboard shortcuts (basic)
    document.addEventListener('keydown', (e) => {
        if (videoPlayerModal.classList.contains('active')) { // Only apply if player is active
            switch (e.key) {
                case ' ': // Spacebar for play/pause
                    e.preventDefault(); // Prevent page scroll
                    playPauseBtn.click();
                    break;
                case 'm': // M for mute/unmute
                    muteBtn.click();
                    break;
                case 'ArrowRight': // Seek forward 5 seconds
                    mainVideoPlayer.currentTime += 5;
                    showControls();
                    break;
                case 'ArrowLeft': // Seek backward 5 seconds
                    mainVideoPlayer.currentTime -=