import SVGIcon from '@/components/svg-icon';

interface HowToPlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HowToPlay({ isOpen, onClose }: HowToPlayProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center animate-fadeIn">
      {/* Backdrop with blur */}
      <div
        className="absolute inset-0  bg-black/70 backdrop-blur-md animate-fadeIn"
        onClick={onClose}
      />

      {/* Popup Box */}

      <div className="relative bg-black border border-white rounded-[8px] w-[477px] h-[451px] py-6 px-5 shadow-[3px_4px_4px_0_rgba(0,0,0,0.25)] backdrop-blur-[20px] animate-scaleIn overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-[13px] right-[15px] w-[32px] h-[32px] flex items-center justify-center rounded-full bg-transparent border-2 border-white fill-white transition-all hover:border-[#00FF00] hover:fill-[#00FF00]"
        >
          <SVGIcon name="closeIcon" />
        </button>
        {/* Title */}
        <h2 className="text-xl font-semibold text-white uppercase tracking-wider text-center mb-6">
          Ladyboy Game
        </h2>
        <div className="flex flex-col gap-4">
          {/* How to play Section */}
          <div className="flex flex-col gap-4">
            <h3 className="text-base font-semibold text-white text-center">
              How to play
            </h3>
            <p className="text-[11px] text-[#D2D2D2] leading-relaxed">
              Lorem ipsum dolor sit amet consectetur. Nulla convallis sed quam
              quibusdam consectetur element vitae. Velit in placerat auctor sit
              placerat. Neque aliqu bibendum ultrices sed viverra nec. Nam. Amet
              sodales lectus mi dis lectus velit. Metus nulla lorem aliquet ac
              vestibulum ultrices nulla lectus proin. Egestas pellentesque
              fermentum sagittis purus nulla orci lectus dignissim gravida.
              Dictumst nulla magna lacus ac elit purus mi adipiscing. Vitae
              habitasse vitae arcu et. Non gravida tristique ornare pharetra sit
              eget consequat.
            </p>
            <p className="text-[11px] text-[#D2D2D2] leading-relaxed">
              Enim mollis commodo magna est dellend quis enim bandit. Placerat
              at sed ultrices auctor ultrices mi quis. Commodo faucibus placerat
              turpis ligula. Integer quis vel amet tellus venenatis semper
              purus. Tellus ullamcorper pellentesque at lacus a volutpat tempus
              tellus auctor sit cursus diam.
            </p>
          </div>

          {/* Payouts Section */}
          <div className="flex flex-col gap-4">
            <h3 className="text-base font-semibold text-white text-center">
              Payouts
            </h3>
            <p className="text-[11px] text-[#D2D2D2] leading-relaxed">
              Placerat eu fermentum donec a duple aliquam ord diam scelerisque.
              Integer neque cursus arcu aliquam non proin molis. Tortor nibh sit
              sed facilisis a bibendum. Venenatis vero et lectus ac tincidunt
              nullam. Porttitor at mi porttitor auctor aliquet. Nisi dui senatus
              ultrices neque libero dictum. Purus sed auctor scelerisque orci.
              Armet consequat elit suspendisse aliquam in neque lectus nunc.
              Cras nisl proin cras amet ululitant. Model iaculis.
            </p>
            <p className="text-[11px] text-[#D2D2D2] leading-relaxed">
              Euismod facilisi leo facilisi dictum sit. Sapien tempus facilisi
              aliquet duis at sed posuere sit pellentesque. Voulpat arcu vitae
              nulla adipiscing. Viverra quis tellus ullamcorper purus pretibus
              et magnis. Feugiat bibendum aliydet velit a met neque. Neque
              pellentesque turpis donec tristique quis eupo ultrices aliquet
              odio. Tristunt malesuada neque pretium anmibula ornare venenatis
              rutrum sit. Bibendum iuris cursus lorem.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
