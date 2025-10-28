using System.Collections.Generic;

namespace FactoryTrack.Api.Models
{
    public class Factory
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;

        public virtual ICollection<Product> Products { get; set; } = new HashSet<Product>();
    }
}