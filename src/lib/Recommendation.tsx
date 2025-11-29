import { mongoService } from "@/integrations/mongo/mongoService";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/AuthContext";
import { useNavigate} from "react-router-dom";
import { useEffect } from "react";

// Configuration
const COLLECTION_NAME = 'recommended_product'; 


// Define the type for the data we pass to the mutation
type TrackData = {
  userId: string;
  categoryId: number;
};

type RecommendationData = {
  user_id: string;
  recommended_product_id: number[];
  category_clicks: object
}

function createRecommendationData(data: any): RecommendationData{
  return {
    user_id: data.user_id,
    recommended_product_id: data.recommended_product_id,
    category_clicks: data.category_clicks
  }
}

// export const useTrackClick = () => {
export const useTrackClick = () => {
  return useMutation({
    mutationKey: ["trackClick"],
    mutationFn: async ({ userId, categoryId }: TrackData) => {
      const recommendationDataJson = await mongoService.read(
        COLLECTION_NAME,
        { user_id: userId}
      );
      
      const recommendationData = createRecommendationData(recommendationDataJson?.[0]);
      // const recommendationData = recommendationDataJson?.[0];
      console.log("Before ", recommendationData.category_clicks);

      //if category id is yet be inserted into mongodb
      if (recommendationData.category_clicks[categoryId]) {
        recommendationData.category_clicks[categoryId] = recommendationData.category_clicks[categoryId]+1;
      }
      else {
        recommendationData.category_clicks[-1] = categoryId;
        recommendationData.category_clicks[categoryId] = 1;
      }
      console.log("UPDATED ", recommendationData.category_clicks)
      await mongoService.update(
        COLLECTION_NAME,
        { user_id: userId },
        { category_clicks: recommendationData.category_clicks}
      );
    },
  });
};


// Define the detailed handler
export const handleViewDetails = (productId: number, categoryId?: number, userId?: string) => {
  const { mutateAsync:useTrack} = useTrackClick();
  const navigate = useNavigate();
  console.log("Entering handleViewDetails");
  // if (userId.length == 0) {
  //   userId = "guest"
  // }

  if (userId && typeof categoryId === "number") {
    const trackData : TrackData = {
      userId: userId,
      categoryId: categoryId
    }
    useTrack(trackData);
  } else {
    console.warn("User not logged in or categoryId missing, cannot track click.");
  }

  navigate(`/product/${productId}`);
};
