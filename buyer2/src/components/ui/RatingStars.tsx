type RatingStarsProps = {
  rating: number;
  sizeClass?: string;
  activeColorClass?: string;
};

export function RatingStars({ rating, sizeClass = "text-xs", activeColorClass = "text-primary" }: RatingStarsProps) {
  const full = Math.floor(rating);
  const hasHalf = rating - full >= 0.5;

  return (
    <div className="flex items-center">
      {Array.from({ length: 5 }).map((_, idx) => {
        const star = idx + 1;
        const icon = star <= full ? "fa-solid fa-star" : hasHalf && star === full + 1 ? "fa-solid fa-star-half-stroke" : "fa-regular fa-star";
        return <i key={star} className={`${icon} ${activeColorClass} ${sizeClass}`} />;
      })}
    </div>
  );
}
