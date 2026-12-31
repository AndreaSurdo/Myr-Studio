(function () {
    'use strict';

    window.MYR_PRODUCTS = {
        '1': {
            id: '1',
            title: 'Tan Crossbody',
            year: '2024',
            price: '€ 850.00',
            priceNum: 850,
            currency: 'EUR',
            webp: 'assets/bag-1.webp',
            jpg: 'assets/bag-1.jpg',
            desc: 'A masterclass in restraint. This crossbody features vegetable-tanned leather that ages gracefully, mirroring your daily journey. Compact, handy, and effortlessly chic.',
            model: 'womens_flap_satchel_bag_satchel_style.glb'
        },
        '2': {
            id: '2',
            title: 'White Clutch',
            year: '2024',
            price: '€ 620.00',
            priceNum: 620,
            currency: 'EUR',
            webp: 'assets/bag-2.webp',
            jpg: 'assets/bag-2.jpg',
            desc: 'Purity in form. The White Clutch is your perfect companion for evening elegance. Minimalist lines meet artisan craft for a truly trendy silhouette.',
            model: 'womens_flap_satchel_bag_satchel_style.glb'
        },
        '3': {
            id: '3',
            title: 'Noir Collection',
            year: '2023',
            price: '€ 1,200.00',
            priceNum: 1200,
            currency: 'EUR',
            webp: 'assets/bag-3.webp',
            jpg: 'assets/bag-3.jpg',
            desc: 'Maximum impact, zero noise. Saturated noir leather for an abyss-like finish. The ultimate statement piece for the modern metropolitan wardrobe.',
            model: 'womens_flap_satchel_bag_satchel_style.glb'
        },
        '4': {
            id: '4',
            title: 'Urban Utility',
            year: '2023',
            price: '€ 550.00',
            priceNum: 550,
            currency: 'EUR',
            webp: 'assets/bag-4.webp',
            jpg: 'assets/bag-4.jpg',
            desc: 'Engineered for the metropolis. Technical durability meets artisanal construction. Water-resistant, light, and intuitively designed for your essentials.',
            model: 'womens_flap_satchel_bag_satchel_style.glb'
        }
    };

    window.normalizeProductImage = function (src) {
        if (typeof src !== 'string') return '';
        return src.replace(/^(assets\/(?:bag-\d+|hero|sustainability-hero))\.png$/i, '$1.webp');
    };
})();
