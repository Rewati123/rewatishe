import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, Users, Play } from "lucide-react";

const shows = [
  {
    id: 1,
    title: "Women in Tech",
    host: "Anjali Gupta",
    time: "Mon-Fri 9:00 AM",
    listeners: "2.3k",
    image: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=300&h=200&fit=crop",
    description: "Exploring careers and innovations in technology"
  },
  {
    id: 2,
    title: "Startup Stories",
    host: "Meera Patel",
    time: "Tue, Thu 7:00 PM",
    listeners: "1.8k",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=300&h=200&fit=crop",
    description: "Real stories from women entrepreneurs"
  },
  {
    id: 3,
    title: "Financial Freedom",
    host: "Kavya Singh",
    time: "Wed 6:00 PM",
    listeners: "3.1k",
    image: "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=300&h=200&fit=crop",
    description: "Investment tips and financial planning"
  },
  {
    id: 4,
    title: "Health & Wellness",
    host: "Dr. Ritu Sharma",
    time: "Daily 11:00 AM",
    listeners: "2.7k",
    image: "https://images.unsplash.com/photo-1582562124811-c09040d0a901?w=300&h=200&fit=crop",
    description: "Mental and physical wellness tips"
  },
  {
    id: 5,
    title: "Creative Corner",
    host: "Asha Reddy",
    time: "Sat-Sun 4:00 PM",
    listeners: "1.5k",
    image: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=300&h=200&fit=crop",
    description: "Art, design, and creative pursuits"
  },
  {
    id: 6,
    title: "Global Perspectives",
    host: "Nisha Agarwal",
    time: "Mon 8:00 PM",
    listeners: "2.0k",
    image: "https://images.unsplash.com/photo-1487058792275-0ad4aaf24ca7?w=300&h=200&fit=crop",
    description: "International women's stories and cultures"
  }
];

export const ShowsGrid = () => {
  return (
    <section className="py-16 px-4">
      <div className="w-full">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-white mb-4">Popular Shows</h2>
          <p className="text-white/80 max-w-2xl mx-auto">
            Discover inspiring content across various topics designed to empower and educate women
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shows.map((show) => (
            <Card key={show.id} className="bg-black/40 backdrop-blur-sm border-white/20 overflow-hidden hover:scale-105 transition-transform duration-300">
              <div className="relative">
                <img 
                  src={show.image} 
                  alt={show.title}
                  className="w-full h-48 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                <Button 
                  size="sm" 
                  className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white rounded-full"
                >
                  <Play className="h-4 w-4" />
                </Button>
              </div>
              
              <CardContent className="p-6">
                <h3 className="text-xl font-bold text-white mb-2">{show.title}</h3>
                <p className="text-pink-400 font-medium mb-2">by {show.host}</p>
                <p className="text-white/80 text-sm mb-4">{show.description}</p>
                
                <div className="flex items-center justify-between text-white/60 text-sm">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{show.time}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    <span>{show.listeners}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button variant="outline" size="lg" className="border-white/30 text-white hover:bg-white/10">
            View All Shows
          </Button>
        </div>
      </div>
    </section>
  );
};
