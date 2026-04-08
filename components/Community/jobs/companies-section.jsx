// components/Jobs/CompaniesSection.js
import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, CheckCircle, Users, MapPin } from "lucide-react";
import { supabase } from "@/lib/supabase";

const CompaniesSection = () => {
  const scrollRef = useRef(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      
      // Fetch companies with follower count
      const { data: companiesData, error: companiesError } = await supabase
        .from('companypages')
        .select(`
          id,
          name,
          logo_url,
          cover_url,
          size,
          location,
          headquarters,
          industry,
          tagline,
          company_followers(count)
        `)
        .limit(8)
        .order('created_at', { ascending: false });

      if (companiesError) throw companiesError;

      if (companiesData && companiesData.length > 0) {
        // Transform the data to match your UI structure
        const transformedCompanies = companiesData.map(company => ({
          id: company.id,
          name: company.name,
          banner: company.cover_url,
          logo: company.logo_url,
          employees: formatEmployeeCount(company.size),
          location: company.headquarters || company.location || "Location not specified",
          title: company.tagline || `${company.name} - ${company.industry}`,
          description: generateCompanyDescription(company),
          industry: company.industry
        }));

        setCompanies(transformedCompanies);
      } else {
        setCompanies([]);
      }
    } catch (err) {
      console.error('Error fetching companies:', err);
      setError('Failed to load companies');
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  };

  const formatEmployeeCount = (size) => {
    if (!size) return "Size not specified";
    
    const sizeMap = {
      '1-10': '1-10 employees',
      '11-50': '11-50 employees',
      '51-200': '51-200 employees',
      '201-500': '201-500 employees',
      '501-1000': '501-1000 employees',
      '1001-5000': '1001-5000 employees',
      '5001-10000': '5001-10,000 employees',
      '10001+': '10,001+ employees'
    };
    
    return sizeMap[size] || `${size} employees`;
  };

  const generateCompanyDescription = (company) => {
    if (company.tagline) {
      return company.tagline;
    }
    
    return `${company.name} is a ${company.industry} company${company.location ? ` based in ${company.location}` : ''}. Discover opportunities and join their growing team.`;
  };

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -350, behavior: "smooth" });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 350, behavior: "smooth" });
    }
  };

  if (loading) {
    return (
      <div className="mt-6 bg-white rounded-lg border border-gray-300 shadow-sm p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="flex gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="min-w-[320px] bg-gray-200 rounded-lg h-64"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-6 bg-white rounded-lg border border-gray-300 shadow-sm p-6">
        <div className="text-center text-gray-500">
          <p>{error}</p>
          <button 
            onClick={fetchCompanies}
            className="mt-2 text-blue-600 hover:text-blue-800"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (companies.length === 0) {
    return (
      <div className="mt-6 bg-white rounded-lg border border-gray-300 shadow-sm p-6">
        <div className="text-center text-gray-500">
          <p>No companies found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 bg-white rounded-lg border border-gray-300 shadow-sm p-6 relative">
      {/* Header - Smaller Size */}
      <h2 className="text-xl font-bold text-gray-900">
        Explore companies that hire for your skills
      </h2>
      <p className="text-gray-500 text-xs mt-1">Promoted</p>

      {/* Arrows */}
      {companies.length > 1 && (
        <div className="absolute top-6 right-6 flex gap-2">
          <button
            onClick={scrollLeft}
            className="w-8 h-8 flex items-center justify-center border rounded-full bg-white hover:bg-gray-100 shadow"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={scrollRight}
            className="w-8 h-8 flex items-center justify-center border rounded-full bg-white hover:bg-gray-100 shadow"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Cards Container */}
      <div
        ref={scrollRef}
        className="flex gap-4 mt-4 overflow-x-scroll scrollbar-hide scroll-smooth"
      >
        {companies.map((company) => (
          <div
            key={company.id}
            className="min-w-[320px] max-w-[320px] bg-white rounded-lg border border-gray-300 shadow-sm overflow-hidden"
          >
            {/* Banner - Reduced Height */}
            <div className="relative">
              {company.banner ? (
                <img 
                  src={company.banner} 
                  className="w-full h-16 object-cover" 
                  alt={`${company.name} banner`}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'block';
                  }}
                />
              ) : null}
              <div 
                className={`w-full h-16 bg-gradient-to-r from-blue-500 to-purple-600 ${company.banner ? 'hidden' : 'block'}`}
              ></div>

              {/* Logo */}
              {company.logo ? (
                <img
                  src={company.logo}
                  className="w-12 h-12 rounded-lg border-2 border-white bg-white shadow absolute left-3 -bottom-4"
                  alt={`${company.name} logo`}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div 
                className={`w-12 h-12 rounded-lg border-2 border-white bg-gray-200 shadow absolute left-3 -bottom-4 flex items-center justify-center text-xs font-bold text-gray-600 ${company.logo ? 'hidden' : 'flex'}`}
              >
                {company.name.substring(0, 2).toUpperCase()}
              </div>
            </div>

            {/* Content - Reduced Padding */}
            <div className="pt-6 px-3 pb-4">
              {/* Company Name - Smaller */}
              <h3 className="text-md font-bold text-gray-900">{company.name}</h3>

              {/* Company Info - Smaller Text */}
              <p className="text-xs text-gray-600 mt-1 flex items-center">
                <Users size={12} className="mr-1" />
                {company.employees}
                <span className="mx-1">·</span>
                <MapPin size={12} className="mr-1" />
                {company.location}
              </p>

              {/* Actively Recruiting - Smaller */}
              <p className="text-green-600 text-xs flex items-center mt-1">
                <CheckCircle size={14} className="mr-1" />
                Actively recruiting
              </p>

              {/* Gray box - Reduced Padding */}
              <div className="bg-gray-100 rounded-md p-2 mt-3">
                <p className="font-semibold text-xs text-gray-900">{company.title}</p>
                <p className="text-xs text-gray-700 mt-1 leading-relaxed">
                  {company.description}
                </p>
              </div>

              {/* Action Buttons - Smaller */}
              <div className="flex gap-2 mt-3">
                <button className="flex-1 text-xs py-1.5 px-3 border border-gray-400 text-gray-700 rounded-full hover:bg-gray-50 transition-colors">
                  Follow
                </button>
                <button className="flex-1 text-xs py-1.5 px-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors">
                  View jobs
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CompaniesSection;