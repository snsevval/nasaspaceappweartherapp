import React from 'react';
import { Sparkles } from 'lucide-react';

function Hero() {
  return (
    <div className="text-center mb-16 pt-12">
      <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 border border-purple-500/30 rounded-full mb-6">
        <Sparkles className="w-4 h-4 text-purple-400" />
        <span className="text-sm text-purple-300">AI-Powered Weather Analysis</span>
      </div>
      
      <h1 className="text-5xl md:text-6xl font-bold mb-6">
        Don't Let Weather
        <br />
        <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
          Ruin Your Adventure
        </span>
      </h1>
      
      <p className="text-xl text-gray-300 max-w-3xl mx-auto mb-8">
        Plan your outdoor activities with confidence using 20 years of NASA Earth Science data
      </p>

      <button className="px-12 py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full font-bold text-lg hover:shadow-2xl hover:shadow-purple-500/50 transition-all transform hover:scale-105">
        Start Planning
      </button>
    </div>
  );
}

export default Hero;