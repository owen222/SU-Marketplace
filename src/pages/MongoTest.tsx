// src/pages/MongoTest.tsx
import { useEffect, useState } from "react";
import { mongoService } from "@/integrations/mongo/mongoService";

export default function MongoTest() {
  const [mongoData, setMongoData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form states for Create
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductCategory, setNewProductCategory] = useState("");
  
  // Form states for Update
  const [updateId, setUpdateId] = useState("");
  const [updatePrice, setUpdatePrice] = useState("");
  
  // Form state for Delete
  const [deleteId, setDeleteId] = useState("");

  // READ - Fetch all products
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log("Fetching data...");
      const data = await mongoService.read('products', {});
      console.log("Data received:", data);
      setMongoData(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // CREATE - Add new product
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      
      const newProduct = {
        name: newProductName,
        price: parseFloat(newProductPrice),
        category: newProductCategory,
        createdAt: new Date().toISOString()
      };
      
      console.log("Creating product:", newProduct);
      const result = await mongoService.create('products', newProduct);
      console.log("Created:", result);
      
      // Clear form
      setNewProductName("");
      setNewProductPrice("");
      setNewProductCategory("");
      
      // Refresh data
      await fetchData();
      alert("Product created successfully!");
    } catch (err: any) {
      console.error("Create error:", err);
      setError(err.message);
      alert("Error creating product: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // UPDATE - Update product price by ID
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      
      console.log("Updating product with ID:", updateId);
      const result = await mongoService.update(
        'products',
        { _id: updateId }, // MongoDB ObjectId format
        { price: parseFloat(updatePrice) }
      );
      console.log("Updated:", result);
      
      // Clear form
      setUpdateId("");
      setUpdatePrice("");
      
      // Refresh data
      await fetchData();
      alert(`Updated ${result.modifiedCount} product(s)`);
    } catch (err: any) {
      console.error("Update error:", err);
      setError(err.message);
      alert("Error updating product: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // DELETE - Delete product by ID
  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      
      console.log("Deleting product with ID:", deleteId);
      const result = await mongoService.delete(
        'products',
        { _id: deleteId }
      );
      console.log("Deleted:", result);
      
      // Clear form
      setDeleteId("");
      
      // Refresh data
      await fetchData();
      alert(`Deleted ${result.deletedCount} product(s)`);
    } catch (err: any) {
      console.error("Delete error:", err);
      setError(err.message);
      alert("Error deleting product: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <h1>MongoDB CRUD Test</h1>
      
      {error && (
        <div style={{ padding: "10px", background: "#ffebee", color: "#c62828", marginBottom: "20px", borderRadius: "4px" }}>
          Error: {error}
        </div>
      )}
      
      {loading && <p>Loading...</p>}

      {/* CREATE Form */}
      <div style={{ marginBottom: "30px", padding: "20px", border: "1px solid #ddd", borderRadius: "8px" }}>
        <h2>Create Product</h2>
        <form onSubmit={handleCreate}>
          <div style={{ marginBottom: "10px" }}>
            <input
              type="text"
              placeholder="Product Name"
              value={newProductName}
              onChange={(e) => setNewProductName(e.target.value)}
              required
              style={{ padding: "8px", marginRight: "10px", width: "200px" }}
            />
            <input
              type="number"
              step="0.01"
              placeholder="Price"
              value={newProductPrice}
              onChange={(e) => setNewProductPrice(e.target.value)}
              required
              style={{ padding: "8px", marginRight: "10px", width: "100px" }}
            />
            <input
              type="text"
              placeholder="Category"
              value={newProductCategory}
              onChange={(e) => setNewProductCategory(e.target.value)}
              required
              style={{ padding: "8px", marginRight: "10px", width: "150px" }}
            />
            <button type="submit" style={{ padding: "8px 16px", background: "#4CAF50", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
              Create
            </button>
          </div>
        </form>
      </div>

      {/* UPDATE Form */}
      <div style={{ marginBottom: "30px", padding: "20px", border: "1px solid #ddd", borderRadius: "8px" }}>
        <h2>Update Product Price</h2>
        <form onSubmit={handleUpdate}>
          <div style={{ marginBottom: "10px" }}>
            <input
              type="text"
              placeholder="Product ID"
              value={updateId}
              onChange={(e) => setUpdateId(e.target.value)}
              required
              style={{ padding: "8px", marginRight: "10px", width: "250px" }}
            />
            <input
              type="number"
              step="0.01"
              placeholder="New Price"
              value={updatePrice}
              onChange={(e) => setUpdatePrice(e.target.value)}
              required
              style={{ padding: "8px", marginRight: "10px", width: "100px" }}
            />
            <button type="submit" style={{ padding: "8px 16px", background: "#2196F3", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
              Update
            </button>
          </div>
        </form>
      </div>

      {/* DELETE Form */}
      <div style={{ marginBottom: "30px", padding: "20px", border: "1px solid #ddd", borderRadius: "8px" }}>
        <h2>Delete Product</h2>
        <form onSubmit={handleDelete}>
          <div style={{ marginBottom: "10px" }}>
            <input
              type="text"
              placeholder="Product ID"
              value={deleteId}
              onChange={(e) => setDeleteId(e.target.value)}
              required
              style={{ padding: "8px", marginRight: "10px", width: "250px" }}
            />
            <button type="submit" style={{ padding: "8px 16px", background: "#f44336", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
              Delete
            </button>
          </div>
        </form>
      </div>

      {/* READ - Display Products */}
      <div style={{ padding: "20px", border: "1px solid #ddd", borderRadius: "8px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2>All Products ({mongoData.length})</h2>
          <button 
            onClick={fetchData} 
            style={{ padding: "8px 16px", background: "#9E9E9E", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}
          >
            Refresh
          </button>
        </div>
        
        {mongoData.length === 0 ? (
          <p>No products found. Create one above!</p>
        ) : (
          <div>
            {mongoData.map((product, index) => (
              <div 
                key={product._id || index} 
                style={{ 
                  padding: "15px", 
                  marginBottom: "10px", 
                  background: "#f5f5f5", 
                  borderRadius: "4px",
                  border: "1px solid #e0e0e0"
                }}
              >
                <div><strong>ID:</strong> {product._id}</div>
                <div><strong>Name:</strong> {product.name}</div>
                <div><strong>Price:</strong> ${product.price}</div>
                <div><strong>Category:</strong> {product.category}</div>
                {product.createdAt && <div><strong>Created:</strong> {new Date(product.createdAt).toLocaleString()}</div>}
              </div>
            ))}
          </div>
        )}
        
        <details style={{ marginTop: "20px" }}>
          <summary style={{ cursor: "pointer", fontWeight: "bold" }}>View Raw JSON</summary>
          <pre style={{ background: "#f5f5f5", padding: "15px", borderRadius: "4px", overflow: "auto" }}>
            {JSON.stringify(mongoData, null, 2)}
          </pre>
        </details>
      </div>
    </div>
  );
}
