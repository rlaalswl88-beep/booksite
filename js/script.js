 const KAKAO_KEY = "e14255217490e2c5f5c05149f4bd825b";
        let KYOBO_DATA = null;
        let todaySwiper = null;
        let todayFlatData = [];

        window.addEventListener('scroll', () => {
            const header = document.getElementById('mainHeader');
            header.classList.toggle('header-compact', window.scrollY > 100);
        });

        /** 카카오 검색 API 호출 (공용) */
        async function fetchKakaoList(query, size = 10, page = 1) {
            try {
                const res = await fetch(`https://dapi.kakao.com/v3/search/book?query=${encodeURIComponent(query)}&size=${size}&page=${page}`, {
                    headers: { Authorization: `KakaoAK ${KAKAO_KEY}` }
                });
                const data = await res.json();
                return data.documents.map(doc => ({
                    title: doc.title,
                    author: doc.authors.join(', '),
                    img: doc.thumbnail || 'https://via.placeholder.com/200x300',
                    price: doc.price
                }));
            } catch (e) {
                console.error("API Fetch Error:", e);
                return [];
            }
        }

        async function loadJsonData() {
            try {
                const response = await fetch('data/mainData.json');
                KYOBO_DATA = await response.json();
                
                todayFlatData = [];
                const cates = ['KOR', 'ENG', 'EBK', 'SAM', 'HOT', 'ONLY'];
                cates.forEach(c => {
                    (KYOBO_DATA.today[c] || []).forEach(b => {
                        todayFlatData.push({ ...b, category: c });
                    });
                });

                initApp();
            } catch (error) {
                console.error("Data Load Error:", error);
            }
        }

        async function initApp() {
            if(!KYOBO_DATA) return;
            renderBanners();
            initTodaySlider();

            // API 연동: 베스트, 작가, 출판사, MD 추천
            const best = await fetchKakaoList("베스트셀러", 10, 1);
            renderGrid('bestGrid', best, true);

            const author = await fetchKakaoList("이억배", 6, 1);
            renderGrid('authorGrid', author);

            const publisher = await fetchKakaoList("추천도서", 6, 1);
            renderGrid('publisherGrid', publisher);

            renderMDSection("소설");
        }

        function bookCard(book, rank = null) {
            return `
                <div class="cursor-pointer group flex flex-col" onclick="fetchDetail('${book.title}')">
                    <div class="relative aspect-[1/1.45] bg-[#f2f2f2] rounded border overflow-hidden mb-3">
                        ${rank ? `<div class="absolute top-0 left-0 bg-black/60 text-white px-2 py-1 fz-12 fw-700">${rank}</div>` : ''}
                        <img src="${book.img}" class="w-full h-full object-cover transition-transform group-hover:-translate-y-2">
                    </div>
                    <p class="fz-14 fw-700 line-clamp-2 mb-1 group-hover:underline h-10">${book.title}</p>
                    <p class="fz-12 text-gray-400 line-clamp-1">${book.author || '교보문고'}</p>
                    ${book.price ? `<p class="fz-14 fw-700 text-[#00814a] mt-1">${book.price.toLocaleString()}원</p>` : ''}
                </div>`;
        }

        function renderGrid(id, books, showRank = false) {
            const el = document.getElementById(id);
            if(el) el.innerHTML = books.map((b, i) => bookCard(b, showRank ? i+1 : null)).join('');
        }

        async function renderMDSection(query) {
            const books = await fetchKakaoList(query, 18, 1);
            const el = document.getElementById('mdList');
            if(el) el.innerHTML = books.map(b => `<div class="min-w-[170px]">${bookCard(b)}</div>`).join('');
        }

        function renderBanners() {
            const wrap = document.getElementById('mainBannerWrapper');
            KYOBO_DATA.banners.forEach(b => {
                wrap.innerHTML += `<div class="swiper-slide"><img src="${b.img || 'https://via.placeholder.com/890x380'}" class="w-full h-full object-cover"></div>`;
            });
            new Swiper(".mainSwiper", { 
                loop: true, autoplay: { delay: 4000 }, 
                pagination: { el: ".swiper-pagination", clickable: true },
                navigation: { nextEl: ".swiper-button-next", prevEl: ".swiper-button-prev" }
            });
        }

        function initTodaySlider() {
            if (!todayFlatData.length) return;
            const wrapper = document.getElementById('todaySliderWrapper');
            wrapper.innerHTML = todayFlatData.map(b => `
                <div class="swiper-slide cursor-pointer" onclick="fetchDetail('${b.title}')">
                    <img src="${b.img}" class="rounded-lg border bg-white transition-transform hover:scale-105">
                    <div class="mt-3 text-center">
                        <p class="text-[12px] font-bold line-clamp-1 text-gray-700">${b.title}</p>
                        <p class="text-[11px] text-gray-400 mt-1">${typeof b.author === 'string' && b.author.length < 15 ? b.author : ''}</p>
                    </div>
                </div>`).join('');

            if (todaySwiper) todaySwiper.destroy();
            todaySwiper = new Swiper(".todaySwiper", {
                slidesPerView: 4, spaceBetween: 30,
                on: {
                    init: function() { updateTodayUI(0); },
                    slideChange: function() { updateTodayUI(this.activeIndex); }
                }
            });
            document.getElementById('todayNextBtn').onclick = () => todaySwiper.slideNext();
            document.getElementById('todayPrevBtn').onclick = () => todaySwiper.slidePrev();
        }

        function updateTodayUI(idx) {
            const book = todayFlatData[idx];
            if (!book) return;
            const detailBox = document.getElementById('todayBookDetail');
            detailBox.style.opacity = 0;
            detailBox.style.transform = "translateY(10px)";
            setTimeout(() => {
                document.getElementById('detailImg').src = book.img;
                document.getElementById('detailTitle').innerText = book.title;
                document.getElementById('detailSubtitle').innerText = book.author; 
                document.getElementById('detailDesc').innerText = book.price; 
                detailBox.style.opacity = 1;
                detailBox.style.transform = "translateY(0)";
            }, 200);

            document.querySelectorAll('#todayTabs .cate-btn').forEach(b => {
                const isActive = b.dataset.cate === book.category;
                b.classList.toggle('fw-700', isActive);
                b.classList.toggle('text-[#00814a]', isActive);
                b.classList.toggle('underline', isActive);
                b.classList.toggle('active', isActive);
                b.classList.toggle('text-gray-500', !isActive);
            });
        }

        async function fetchDetail(query) {
            const modal = document.getElementById('customDetailModal');
            const body = document.getElementById('modalBody');
            modal.classList.add('active');
            body.innerHTML = '<div class="w-full text-center py-40 fz-16 font-bold text-gray-300">Loading...</div>';
            try {
                const res = await fetch(`https://dapi.kakao.com/v3/search/book?query=${encodeURIComponent(query)}`, {
                    headers: { Authorization: `KakaoAK ${KAKAO_KEY}` }
                });
                const data = await res.json();
                const b = data.documents[0];
                if(b) {
                    body.innerHTML = `
                        <div class="w-1/3 shrink-0"><img src="${b.thumbnail.replace('R120x174', 'R400x0')}" class="w-full rounded-xl shadow-2xl"></div>
                        <div class="flex-1 flex flex-col justify-center">
                            <h2 class="fz-24 fw-700 mb-4">${b.title}</h2>
                            <p class="fz-16 text-gray-500 mb-8">${b.authors.join(', ')} | ${b.publisher}</p>
                            <div class="bg-gray-50 p-8 rounded-2xl mb-8 flex justify-between items-center">
                                <div><span class="fz-12 text-gray-400 block mb-1">판매가</span><span class="fz-24 fw-700 text-[#00814a]">${b.price.toLocaleString()}원</span></div>
                                <div class="text-gray-400 line-through">${b.sale_price > 0 ? b.sale_price.toLocaleString() + '원' : ''}</div>
                            </div>
                            <p class="fz-14 text-gray-600 leading-relaxed">${b.contents}...</p>
                            <div class="mt-auto flex gap-4"><button class="flex-1 h-14 border border-[#00814a] text-[#00814a] fw-700 rounded-xl">장바구니</button><button class="flex-1 h-14 bg-[#00814a] text-white fw-700 rounded-xl hover:opacity-90">바로구매</button></div>
                        </div>`;
                }
            } catch(e) { body.innerHTML = '데이터 로드 실패'; }
        }

        document.getElementById('todayTabs').onclick = (e) => {
            const btn = e.target.closest('.cate-btn');
            if(!btn) return;
            const targetIndex = todayFlatData.findIndex(b => b.category === btn.dataset.cate);
            if (targetIndex !== -1) todaySwiper.slideTo(targetIndex);
        };

        document.getElementById('mdTabs').onclick = async (e) => {
            const btn = e.target.closest('.cate-btn');
            if(!btn) return;
            document.querySelectorAll('#mdTabs .cate-btn').forEach(b => {
                b.classList.remove('fw-700', 'text-[#00814a]', 'underline', 'active');
                b.classList.add('text-gray-500');
            });
            btn.classList.add('fw-700', 'text-[#00814a]', 'underline', 'active');
            btn.classList.remove('text-gray-500');
            renderMDSection(btn.dataset.cate);
        };

        document.getElementById('closeModalBtn').onclick = () => document.getElementById('customDetailModal').classList.remove('active');
        document.getElementById('customDetailModal').onclick = (e) => { if(e.target.id === 'customDetailModal') document.getElementById('customDetailModal').classList.remove('active'); };
        document.getElementById('searchBtn').onclick = () => { if(document.getElementById('searchKeyword').value) fetchDetail(document.getElementById('searchKeyword').value); };
        document.getElementById('searchKeyword').onkeypress = (e) => { if(e.key === 'Enter') fetchDetail(e.target.value); };

        loadJsonData();