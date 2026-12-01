import type { Property } from './locationData';
import arrowRight from '../assets/loc-arrow-right.svg';
import './LocationCard.css';
import { srcSetFor } from '../lib/srcset';

type LocationCardProps = {
  property: Property;
};

/**
 * A property in the home page's Locations row: photo, city, name and one way in. A property that
 * is still to come sits quieter, with a "Coming 2027" label, and leads to registering interest.
 */
export default function LocationCard({ property }: LocationCardProps) {
  const { name, city, image, comingSoon, openingYear, href = '#' } = property;
  const soon = openingYear ? `Coming ${openingYear}` : 'Coming soon';
  const body = (
    <>
      <div className="location-card__image">
        <img loading="lazy" decoding="async" src={image} srcSet={srcSetFor(image)} sizes="(max-width: 700px) 262px, 440px" alt="" draggable={false} />
        {comingSoon && <span className="location-card__badge">{soon}</span>}
      </div>

      <div className="location-card__info">
        <p className="location-card__city">{city}</p>
        <h3 className="type-h4 location-card__name">{name}</h3>
        <span className={`location-card__link${comingSoon ? ' location-card__link--soon' : ''}`}>
          <span>{comingSoon ? 'Register interest' : 'View property'}</span>
          <img loading="lazy" decoding="async" src={arrowRight} width={24} height={24} alt="" />
        </span>
      </div>
    </>
  );

  // The whole card is the link
  return (
    <a href={href} className={`location-card location-card--open${comingSoon ? ' location-card--soon' : ''}`} draggable={false}>
      {body}
    </a>
  );
}
