// Фотографии: Unsplash (лицензия Unsplash — бесплатное коммерческое использование).
import hero from '../assets/images/hero.webp';
import ctaHouse from '../assets/images/cta-house.webp';
import whyBlueprint from '../assets/images/why-blueprint.webp';
import teamSite from '../assets/images/team-site.webp';
import roleCustomer from '../assets/images/role-customer.webp';
import roleManager from '../assets/images/role-manager.webp';
import roleMaster from '../assets/images/role-master.webp';
import catHouse from '../assets/images/cat-house-construction.webp';
import catFoundation from '../assets/images/cat-foundation.webp';
import catRoofing from '../assets/images/cat-roofing.webp';
import catApartment from '../assets/images/cat-apartment-renovation.webp';
import catFinishing from '../assets/images/cat-finishing.webp';
import catElectrical from '../assets/images/cat-electrical.webp';
import catPlumbing from '../assets/images/cat-plumbing.webp';
import catWindows from '../assets/images/cat-windows-doors.webp';
import catFacade from '../assets/images/cat-facade.webp';
import catLandscaping from '../assets/images/cat-landscaping.webp';

export const images = { hero, ctaHouse, whyBlueprint, teamSite, roleCustomer, roleManager, roleMaster };

const categoryImages = {
  'house-construction': catHouse,
  foundation: catFoundation,
  roofing: catRoofing,
  'apartment-renovation': catApartment,
  finishing: catFinishing,
  electrical: catElectrical,
  plumbing: catPlumbing,
  'windows-doors': catWindows,
  facade: catFacade,
  landscaping: catLandscaping,
};

/** Фото категории: загруженное администратором (imageUrl) или встроенное по slug. */
export const categoryImage = (category) =>
  category?.imageUrl || categoryImages[category?.slug] || ctaHouse;
