package com.codewave.userservice.testRepos;

import com.codewave.userservice.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserTestRepository extends JpaRepository<User, Long> {
    User findByFirstName(String jayaRam);
    List<User> findByEmail(String mail);
}

