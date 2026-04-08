"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, Store, ShoppingBag, Users, Hash, MessageSquare, Sparkles, Clock, Mic, Camera, Briefcase } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { createShopUrl, createProductUrl, createCategoryUrl, createProfileUrl } from "@/lib/utils/seo-urls";
import AISearchSuggestions from "./ai-search-suggestions";

function useDebouncedValue(value, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

// Helper function to slugify full_name for URLs
const slugifyFullName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

export default function GlobalSearchBar({ placeholder = "Search products, brands, shops, services, and jobs...", className = "", compact = false, showDropdownOnEmpty = true }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [suggestions, setSuggestions] = useState([]);
  const [results, setResults] = useState({
    products: [],
    services: [],
    shops: [],
    people: [],
    posts: [],
    categories: [],
    groups: [],
    pages: [],
    jobs: [],
  });
  const containerRef = useRef(null);
  const lastRunRef = useRef(0);
  const fileInputRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [showAISuggestions, setShowAISuggestions] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Job collections mapping
  const jobCollections = [
    {
      title: "Sustainability",
      slug: "sustainability",
      keywords: ["sustainability", "sustainable", "green", "environment", "eco", "climate"]
    },
    {
      title: "HR", 
      slug: "hr",
      keywords: ["hr", "human resources", "recruitment", "talent", "people", "hiring", "recruiter"]
    },
    {
      title: "Easy Apply",
      slug: "easy-apply",
      keywords: ["easy apply", "quick apply", "instant apply", "fast apply"]
    },
    {
      title: "Pharma Manufacturing",
      slug: "pharma-manufacturing", 
      keywords: ["pharma", "pharmaceutical", "manufacturing", "medicine", "drug", "healthcare"]
    },
    {
      title: "Social Impact",
      slug: "social-impact",
      keywords: ["social impact", "nonprofit", "ngo", "charity", "community", "volunteer"]
    },
    {
      title: "IT Government",
      slug: "it-government",
      keywords: ["government", "public sector", "it government", "federal", "state", "public"]
    },
    {
      title: "Hybrid",
      slug: "hybrid",
      keywords: ["hybrid", "remote", "flexible", "work from home", "wfh", "telecommute"]
    },
    {
      title: "Operations",
      slug: "operations", 
      keywords: ["operations", "operational", "logistics", "supply chain", "management"]
    },
    {
      title: "Biotech",
      slug: "biotech",
      keywords: ["biotech", "biotechnology", "life sciences", "biology", "research", "science"]
    },
    {
      title: "Remote",
      slug: "remote",
      keywords: ["remote", "work from home", "wfh", "telecommute", "distributed"]
    }
  ];

  // Function to find matching job collections based on search query
  const findMatchingJobCollections = (searchQuery) => {
    const query = searchQuery.toLowerCase().trim();
    const matches = [];
    
    jobCollections.forEach(collection => {
      // Check if any keyword matches the query
      const hasKeywordMatch = collection.keywords.some(keyword => 
        query.includes(keyword.toLowerCase())
      );
      
      // Check if collection title matches
      const hasTitleMatch = collection.title.toLowerCase().includes(query);
      
      // Special case for HR - match common HR job titles
      if (collection.slug === 'hr') {
        const hrJobTitles = ['hr manager', 'hr business partner', 'hr generalist', 'recruiter', 'talent acquisition'];
        const hasHRJobMatch = hrJobTitles.some(title => query.includes(title));
        if (hasHRJobMatch) {
          matches.push(collection);
          return;
        }
      }
      
      // Special case for React/developer jobs
      if (query.includes('react') || query.includes('developer') || query.includes('software')) {
        // For developer searches, show remote and hybrid collections
        if (collection.slug === 'remote' || collection.slug === 'hybrid') {
          matches.push(collection);
          return;
        }
      }
      
      if (hasKeywordMatch || hasTitleMatch) {
        matches.push(collection);
      }
    });
    
    return matches.slice(0, 3); // Return top 3 matches
  };

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) {
      setResults({ products: [], services: [], shops: [], people: [], posts: [], categories: [], groups: [], pages: [], jobs: [] });
      setLoading(false);
      if (!showDropdownOnEmpty) {
        setSuggestions([]);
        setOpen(false);
        return;
      }
      (async () => {
        try {
          const { data, error } = await supabase
            .from("ai_analytics")
            .select("top_queries")
            .order("created_at", { ascending: false })
            .limit(1);
          const trends = error ? [] : (data?.[0]?.top_queries || []);
          const sgs = [];
          trends.slice(0, 6).forEach((t) => {
            if (typeof t === "string" && t.trim()) sgs.push({ kind: "trend", label: t.trim() });
          });
          setSuggestions(sgs);
          setOpen(true);
        } catch {
          setSuggestions([]);
          setOpen(true);
        }
      })();
      return;
    }

    let cancelled = false;
    const runId = Date.now();
    lastRunRef.current = runId;
    setLoading(true);

    async function run() {
      try {
        const like = `%${q}%`;
        
        // Find matching job collections
        const jobCollectionMatches = findMatchingJobCollections(q);
        
        // Query in parallel (including jobs if it's a job-related search)
        const [productsRes, shopsRes, peopleRes, postsRes, categoriesRes, groupsRes, pagesRes, aiTrends, jobsRes] = await Promise.all([
          supabase
            .from("listings")
            .select("id, title, description, price, listing_type, slug, shop_id, is_featured, average_rating, total_reviews, created_at")
            .or(`title.ilike.${like},description.ilike.${like}`)
            .is("is_active", true)
            .limit(50),
          supabase
            .from("shops")
            .select("id, shop_name, slug, logo_url, average_rating, total_reviews")
            .or(`shop_name.ilike.${like},shop_description.ilike.${like}`)
            .is("is_active", true)
            .limit(50),
          supabase
            .from("profiles")
            .select("id, full_name, username, avatar_url, follower_count")
            .or(`full_name.ilike.${like},username.ilike.${like}`)
            .is("is_active", true)
            .limit(50),
          supabase
            .from("posts")
            .select("id, content, user_id, created_at, engagement_score")
            .or(`content.ilike.${like}`)
            .eq("is_deleted", false)
            .limit(50),
          supabase
            .from("categories")
            .select("category_id, category, seo_name")
            .or(`category.ilike.${like},description.ilike.${like}`)
            .limit(50),
          supabase
            .from("conversations")
            .select("id, title, conversation_type, created_at")
            .eq("conversation_type", "group")
            .or(`title.ilike.${like}`)
            .limit(50),
          supabase
            .from("support_knowledge_base")
            .select("id, title, category, created_at")
            .or(`title.ilike.${like},content.ilike.${like}`)
            .limit(50),
          supabase
            .from("ai_analytics")
            .select("top_queries")
            .order("created_at", { ascending: false })
            .limit(1),
          // Only query jobs if it's a job-related search
          (jobCollectionMatches.length > 0 || q.toLowerCase().includes('job') || q.toLowerCase().includes('career') || q.toLowerCase().includes('hire')) 
            ? supabase
                .from("jobs")
                .select("id, title, company_name, location, job_type, is_remote, created_at, industry")
                .or(`title.ilike.${like},company_name.ilike.${like},industry.ilike.${like}`)
                .eq("is_active", true)
                .gte("expires_at", new Date().toISOString())
                .limit(10)
            : Promise.resolve({ data: [], error: null })
        ]);

        if (cancelled || runId !== lastRunRef.current) return;

        // AI-like scoring
        const textScore = (text) => {
          if (!text) return 0;
          const lc = text.toLowerCase();
          const i = lc.indexOf(q.toLowerCase());
          if (i === -1) return 0;
          // Earlier occurrence and shorter text score higher
          return 50 + Math.max(0, 30 - i) + Math.max(0, 20 - Math.abs(lc.length - q.length));
        };
        const recencyScore = (dateStr) => {
          if (!dateStr) return 0;
          const days = (Date.now() - new Date(dateStr).getTime()) / (1000*60*60*24);
          return Math.max(0, 40 - Math.min(40, days)); // newer better
        };
        const clamp = (n, min=0, max=100) => Math.max(min, Math.min(max, n||0));

        const rankProducts = (items) => {
          return (items||[]).map(p => {
            const match = Math.max(textScore(p.title), textScore(p.description));
            const featured = p.is_featured ? 20 : 0;
            const rating = clamp((p.average_rating||0) * 10) + clamp((p.total_reviews||0) / 50);
            const fresh = recencyScore(p.created_at);
            const score = match + featured + rating + fresh;
            return { ...p, __score: score };
          }).sort((a,b) => b.__score - a.__score);
        };
        const rankShops = (items) => (items||[]).map(s=>{
          const match = textScore(s.shop_name);
          const pop = clamp((s.average_rating||0) * 10) + clamp((s.total_reviews||0)/50);
          return { ...s, __score: match + pop };
        }).sort((a,b)=>b.__score-a.__score);
        const rankPeople = (items) => (items||[]).map(u=>{
          const match = Math.max(textScore(u.full_name), textScore(u.username));
          const pop = clamp((u.follower_count||0)/100);
          return { ...u, __score: match + pop };
        }).sort((a,b)=>b.__score-a.__score);
        const rankPosts = (items) => (items||[]).map(ps=>{
          const match = textScore(ps.content);
          const eng = clamp(ps.engagement_score||0);
          const fresh = recencyScore(ps.created_at);
          return { ...ps, __score: match + eng + fresh };
        }).sort((a,b)=>b.__score-a.__score);
        const rankCategories = (items) => (items||[]).map(c=>({ ...c, __score: textScore(c.category) })).sort((a,b)=>b.__score-a.__score);
        const rankGroups = (items) => (items||[]).map(g=>({ ...g, __score: textScore(g.title) + recencyScore(g.created_at) })).sort((a,b)=>b.__score-a.__score);
        const rankPages = (items) => (items||[]).map(pg=>({ ...pg, __score: textScore(pg.title) + recencyScore(pg.created_at) })).sort((a,b)=>b.__score-a.__score);
        const rankJobs = (items) => (items||[]).map(j=>({ 
          ...j, 
          __score: Math.max(textScore(j.title), textScore(j.company_name), textScore(j.industry)) + recencyScore(j.created_at) 
        })).sort((a,b)=>b.__score-a.__score);

        const rankedProducts = rankProducts(productsRes.data).slice(0, 10);
        const services = rankedProducts.filter(p => (p.listing_type||"").toLowerCase() === "service").slice(0,5);
        const products = rankedProducts.filter(p => (p.listing_type||"").toLowerCase() !== "service").slice(0,5);

        // Build Amazon-like suggestions including job collections
        const sgs = [];
        sgs.push({ kind: "search", label: `Search "${q}"`, scope: "all" });
        
        // Add job collection suggestions if matches found
        jobCollectionMatches.forEach(collection => {
          sgs.push({ 
            kind: "job-collection", 
            label: `${collection.title} Jobs`, 
            collection: collection,
            emoji: "💼"
          });
        });
        
        sgs.push({ kind: "scope", label: `in Products`, scope: "products", q });
        sgs.push({ kind: "scope", label: `in Services`, scope: "services", q });
        sgs.push({ kind: "scope", label: `in Shops`, scope: "shops", q });
        sgs.push({ kind: "scope", label: `in People`, scope: "people", q });
        sgs.push({ kind: "scope", label: `in Jobs`, scope: "jobs", q });
        
        (categoriesRes.data||[])
          .filter(c => (c.category||"").toLowerCase().startsWith(q.toLowerCase()))
          .slice(0, 5)
          .forEach(c => sgs.push({ kind: "category", label: c.category, category: c }));
        (shopsRes.data||[])
          .filter(s => (s.shop_name||"").toLowerCase().startsWith(q.toLowerCase()))
          .slice(0, 3)
          .forEach(s => sgs.push({ kind: "shop", label: s.shop_name, shop: s }));
        const trends = aiTrends?.data?.[0]?.top_queries || [];
        trends.slice(0, 2).forEach(t => { if (typeof t === 'string' && t.trim()) sgs.push({ kind: 'trend', label: t.trim() }) });
        setSuggestions(sgs);

        const next = {
          products,
          services,
          shops: rankShops(shopsRes.data).slice(0,5),
          people: rankPeople(peopleRes.data).slice(0,5),
          posts: rankPosts(postsRes.data).slice(0,5),
          categories: rankCategories(categoriesRes.data).slice(0,5),
          groups: rankGroups(groupsRes.data).slice(0,5),
          pages: rankPages(pagesRes.data).slice(0,5),
          jobs: rankJobs(jobsRes.data || []).slice(0,5),
          jobCollections: jobCollectionMatches,
        };
        setResults(next);
        setOpen(true);
      } catch (e) {
        console.error("Global search error", e);
        setResults({ products: [], services: [], shops: [], people: [], posts: [], categories: [], groups: [], pages: [], jobs: [] });
        setOpen(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const hasAny = useMemo(() => {
    return (
      (results.products?.length || 0) +
      (results.services?.length || 0) +
      (results.shops?.length || 0) +
      (results.people?.length || 0) +
      (results.posts?.length || 0) +
      (results.categories?.length || 0) +
      (results.groups?.length || 0) +
      (results.pages?.length || 0) +
      (results.jobs?.length || 0) +
      (results.jobCollections?.length || 0)
    ) > 0;
  }, [results]);

  // MODIFIED: Updated goTo function to use full_name for profile redirects
  const goTo = (type, item) => {
    setOpen(false);
    switch (type) {
      case "product":
        router.push(createProductUrl(item));
        break;
      case "shop":
        router.push(createShopUrl(item));
        break;
      case "person":
        // Use full_name for profile URL if available, otherwise fallback to username/id
        const slug = slugifyFullName(item.full_name || item.username || item.id);
        router.push(`/profile/${slug}`);
        break;
      case "post":
        router.push(`/community/post/${item.id}`);
        break;
      case "category":
        router.push(createCategoryUrl(item));
        break;
      case "job":
        router.push(`/community/jobs/${item.id}`);
        break;
      case "job-collection":
        // Add fromSearch parameter when redirecting from search
        router.push(`/community/jobs/collections/${item.slug}?fromSearch=true`);
        break;
      default:
        break;
    }
  };

  const actOnSuggestion = (sg) => {
    if (!sg) return;
    if (sg.kind === 'search') {
      router.push(`/commerce?search=${encodeURIComponent(query.trim())}`);
      return;
    }
    if (sg.kind === 'scope') {
      const qv = encodeURIComponent(sg.q || query.trim());
      if (sg.scope === 'products') router.push(`/commerce?search=${qv}`);
      else if (sg.scope === 'services') router.push(`/commerce?search=${qv}&type=service`);
      else if (sg.scope === 'shops') router.push(`/shops?search=${qv}`);
      else if (sg.scope === 'people') router.push(`/community/search?q=${qv}&tab=people`);
      else if (sg.scope === 'jobs') router.push(`/community/jobs?search=${qv}`);
      return;
    }
    if (sg.kind === 'category') return goTo('category', sg.category);
    if (sg.kind === 'shop') return goTo('shop', sg.shop);
    if (sg.kind === 'trend') {
      router.push(`/commerce?search=${encodeURIComponent(sg.label)}`);
      return;
    }
    if (sg.kind === 'job-collection') {
      return goTo('job-collection', sg.collection);
    }
  };

  const startVoice = () => {
    try {
      const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
      if (!SR) {
        alert('Voice search is not supported in this browser.');
        return;
      }
      const rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const text = e.results?.[0]?.[0]?.transcript || '';
        if (text) {
          setQuery(text);
          setOpen(true);
        }
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const onPickImage = () => {
    fileInputRef.current?.click();
  };

  const onImageSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const name = file.name?.replace(/\.[^.]+$/, '') || 'photo';
    const q = name.replace(/[_-]+/g, ' ').trim();
    if (q) {
      setQuery(q);
      setOpen(true);
    }
    // reset input for subsequent picks
    e.target.value = '';
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative w-full flex items-center">
        <Search className="absolute left-3 text-gray-400 w-5 h-5" />
        <input
          type="text"
          value={query}
          onChange={(e) => { 
            const v = e.target.value; 
            setQuery(v); 
            setActiveIndex(-1); 
            setShowAISuggestions(v.length > 2); 
            if (!showDropdownOnEmpty && v.trim().length === 0) setOpen(false); 
          }}
          onFocus={() => { 
            if (showDropdownOnEmpty || query.trim()) setOpen(true); 
            setShowAISuggestions(query.length > 2); 
          }}
          onKeyDown={(e) => {
            if (!open) return;
            if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(i + 1, (suggestions?.length || 0) - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => Math.max(i - 1, -1)); }
            if (e.key === 'Enter') { if (activeIndex >= 0 && suggestions[activeIndex]) { e.preventDefault(); actOnSuggestion(suggestions[activeIndex]); } }
            if (e.key === 'Escape') { setOpen(false); setShowAISuggestions(false); }
          }}
          placeholder={placeholder}
          className={`w-full pl-10 ${compact ? "pr-20 py-2" : "pr-28 py-2"} border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent`}
        />
        {/* Right controls */}
        <div className="absolute right-2 flex items-center gap-1">
          <button
            type="button"
            aria-label="Search by image"
            onClick={onPickImage}
            className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          >
            <Camera className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Voice search"
            onClick={startVoice}
            className={`p-1.5 rounded hover:bg-gray-100 ${listening ? 'text-amber-600' : 'text-gray-500'}`}
          >
            <Mic className="w-5 h-5" />
          </button>
          {loading && (
            <Loader2 className="h-4 w-4 animate-spin text-gray-400 ml-1" />
          )}
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={onImageSelected} className="hidden" />
      </div>

      {open && (
        <div className="absolute z-50 mt-2 w-full bg-white border rounded-lg shadow-xl max-h-[70vh] overflow-auto">
          {(suggestions?.length > 0) && (
            <div className="p-2">
              <div className="px-2 py-1 text-xs font-semibold text-gray-600 flex items-center gap-2">
                {query ? <Search className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                <span>{query ? 'Suggestions' : 'Trending searches'}</span>
              </div>
              <ul className="mt-1">
                {suggestions.map((sg, idx) => (
                  <li key={`sg-${idx}`}>
                    <button
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => actOnSuggestion(sg)}
                      className={`w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 ${activeIndex===idx ? 'bg-gray-50' : ''}`}
                    >
                      {sg.kind === 'search' && <Search className="w-4 h-4 text-gray-500" />}
                      {sg.kind === 'scope' && <Sparkles className="w-4 h-4 text-amber-500" />}
                      {sg.kind === 'category' && <Hash className="w-4 h-4 text-gray-500" />}
                      {sg.kind === 'shop' && <Store className="w-4 h-4 text-gray-500" />}
                      {sg.kind === 'trend' && <Clock className="w-4 h-4 text-gray-500" />}
                      {sg.kind === 'job-collection' && <Briefcase className="w-4 h-4 text-blue-500" />}
                      <span className="truncate">
                        {sg.kind === 'search' ? sg.label : (
                          sg.kind === 'scope' ? `${query} ${sg.label}` : sg.label
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!hasAny && !loading ? (
            <div className="p-4 text-sm text-gray-500">No results</div>
          ) : (
            <div className="divide-y">
              {/* Job Collections Section */}
              {results.jobCollections && results.jobCollections.length > 0 && (
                <Section title="Job Collections" icon={<Briefcase className="w-4 h-4" />}>
                  {results.jobCollections.map((collection) => (
                    <ResultRow key={`jc-${collection.slug}`} onClick={() => goTo("job-collection", collection)}>
                      <div className="font-medium truncate">{collection.title} Jobs</div>
                      <div className="text-xs text-gray-500 truncate">Browse {collection.title.toLowerCase()} opportunities</div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {/* Individual Jobs */}
              {results.jobs.length > 0 && (
                <Section title="Jobs" icon={<Briefcase className="w-4 h-4" />}>
                  {results.jobs.map((job) => (
                    <ResultRow key={`j-${job.id}`} onClick={() => goTo("job", job)}>
                      <div className="font-medium truncate">{job.title}</div>
                      <div className="text-xs text-gray-500 truncate">
                        {job.company_name} • {job.location} • {job.job_type}
                      </div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {results.products.length > 0 && (
                <Section title="Products" icon={<ShoppingBag className="w-4 h-4" />}>
                  {results.products.map((p) => (
                    <ResultRow key={`p-${p.id}`} onClick={() => goTo("product", p)}>
                      <div className="font-medium truncate">{p.title}</div>
                      <div className="text-xs text-gray-500 capitalize">{p.listing_type?.toLowerCase?.()}</div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {Array.isArray(results.services) && results.services.length > 0 && (
                <Section title="Services" icon={<Sparkles className="w-4 h-4" />}>
                  {results.services.map((p) => (
                    <ResultRow key={`sv-${p.id}`} onClick={() => goTo("product", p)}>
                      <div className="font-medium truncate">{p.title}</div>
                      <div className="text-xs text-gray-500 capitalize">service</div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {results.shops.length > 0 && (
                <Section title="Shops" icon={<Store className="w-4 h-4" />}>
                  {results.shops.map((s) => (
                    <ResultRow key={`s-${s.id}`} onClick={() => goTo("shop", s)}>
                      <div className="font-medium truncate">{s.shop_name}</div>
                      <div className="text-xs text-gray-500 truncate">{s.slug || s.id}</div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {results.people.length > 0 && (
                <Section title="People" icon={<Users className="w-4 h-4" />}>
                  {results.people.map((u) => (
                    <ResultRow key={`u-${u.id}`} onClick={() => goTo("person", u)}>
                      <div className="font-medium truncate">{u.full_name || u.username || "User"}</div>
                      <div className="text-xs text-gray-500">{u.username || u.id}</div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {results.groups.length > 0 && (
                <Section title="Groups" icon={<Users className="w-4 h-4" />}>
                  {results.groups.map((g) => (
                    <ResultRow key={`g-${g.id}`} onClick={() => router.push(`/community/groups/${g.id}`)}>
                      <div className="font-medium truncate">{g.title}</div>
                      <div className="text-xs text-gray-500 truncate">Group</div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {results.pages.length > 0 && (
                <Section title="Pages" icon={<Hash className="w-4 h-4" />}>
                  {results.pages.map((pg) => (
                    <ResultRow key={`pg-${pg.id}`} onClick={() => router.push(`/support/kb/${pg.id}`)}>
                      <div className="font-medium truncate">{pg.title}</div>
                      <div className="text-xs text-gray-500 truncate">{pg.category}</div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {results.categories.length > 0 && (
                <Section title="Categories" icon={<Hash className="w-4 h-4" />}>
                  {results.categories.map((c) => (
                    <ResultRow key={`c-${c.category_id}`} onClick={() => goTo("category", c)}>
                      <div className="font-medium truncate">{c.category}</div>
                      <div className="text-xs text-gray-500 truncate">{c.seo_name || c.category_id}</div>
                    </ResultRow>
                  ))}
                </Section>
              )}

              {results.posts.length > 0 && (
                <Section title="Posts" icon={<MessageSquare className="w-4 h-4" />}>
                  {results.posts.map((ps) => (
                    <ResultRow key={`ps-${ps.id}`} onClick={() => goTo("post", ps)}>
                      <div className="text-sm truncate">{ps.content?.slice(0, 80) || "Post"}</div>
                      <div className="text-xs text-gray-500">{new Date(ps.created_at).toLocaleDateString()}</div>
                    </ResultRow>
                  ))}
                </Section>
              )}
            </div>
          )}
        </div>
      )}

      {/* AI Search Suggestions */}
      <AISearchSuggestions
        query={query}
        context="products"
        show={showAISuggestions && query.length > 2}
        onSuggestionSelect={(suggestion) => {
          setQuery(suggestion.text || suggestion)
          setOpen(true)
          setShowAISuggestions(false)
        }}
      />
    </div>
  );
}

function Section({ title, icon, children }) {
  return (
    <div className="p-2">
      <div className="px-2 py-1 text-xs font-semibold text-gray-600 flex items-center gap-2">
        {icon}
        <span>{title}</span>
      </div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function ResultRow({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center justify-between gap-3"
    >
      {children}
    </button>
  );
}