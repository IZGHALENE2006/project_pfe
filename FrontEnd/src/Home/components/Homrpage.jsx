import Hero from './Hero';
import CalendarStrip from './CalendarStrip';
import OwnerGrid from './OwnerGrid';
import FreelancerGrid from './FreelancerGrid';
import BentoBenefits from './BentoBenefits';
function Homepage() {
  return (
   <>
         <Hero />
        <CalendarStrip />
        <OwnerGrid />
        <FreelancerGrid />
        <BentoBenefits />
   </>
  );
}

export default Homepage;